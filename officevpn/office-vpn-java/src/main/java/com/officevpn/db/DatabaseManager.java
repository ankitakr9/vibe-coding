package com.officevpn.db;

import com.officevpn.config.VpnConfig;
import com.officevpn.model.ConnectionLog;
import com.officevpn.model.User;
import com.officevpn.security.EncryptionUtil;

import java.security.NoSuchAlgorithmException;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

/**
 * MySQL JDBC repository handling users, access control, connection logs,
 * and encrypted office message persistence.
 * Uses PreparedStatement exclusively to prevent SQL injection.
 */
public class DatabaseManager {
    private final String dbUrl;
    private final String dbUser;
    private final String dbPassword;

    public DatabaseManager() {
        this(VpnConfig.getDbUrl(), VpnConfig.getDbUser(), VpnConfig.getDbPassword());
    }

    public DatabaseManager(String dbUrl, String dbUser, String dbPassword) {
        this.dbUrl = dbUrl;
        this.dbUser = dbUser;
        this.dbPassword = dbPassword;
    }

    public Connection getConnection() throws SQLException {
        return DriverManager.getConnection(dbUrl, dbUser, dbPassword);
    }

    /**
     * Ensures the default admin and sample employee accounts have valid
     * salted SHA-256 hashes generated directly by EncryptionUtil.
     */
    public void seedDefaultUsersIfNeeded() throws SQLException, NoSuchAlgorithmException {
        try (Connection conn = getConnection()) {
            ensureUserSeed(conn, "admin", "Meera Kulkarni", "meera.kulkarni@office.local",
                    "IT Security", "ADMIN", "10.8.0.10", true, "Admin@123");
            ensureUserSeed(conn, "aarav.sharma", "Aarav Sharma", "aarav.sharma@office.local",
                    "Engineering", "USER", "10.8.0.11", true, "Office@2026");
            ensureUserSeed(conn, "priya.nair", "Priya Nair", "priya.nair@office.local",
                    "Finance", "USER", "10.8.0.12", true, "Office@2026");
            ensureUserSeed(conn, "rohan.verma", "Rohan Verma", "rohan.verma@office.local",
                    "Operations", "USER", "10.8.0.13", false, "Office@2026");
        }
    }

    private void ensureUserSeed(Connection conn, String username, String fullName, String email,
                                String dept, String role, String virtualIp, boolean active,
                                String initialPassword) throws SQLException, NoSuchAlgorithmException {
        String checkSql = "SELECT user_id, password_hash FROM users WHERE username = ?";
        try (PreparedStatement check = conn.prepareStatement(checkSql)) {
            check.setString(1, username);
            try (ResultSet rs = check.executeQuery()) {
                if (rs.next()) {
                    String existingHash = rs.getString("password_hash");
                    if ("PLACEHOLDER_SEED_ON_BOOT".equals(existingHash)) {
                        String salt = EncryptionUtil.generateSalt();
                        String hash = EncryptionUtil.hashPassword(initialPassword, salt);
                        try (PreparedStatement update = conn.prepareStatement(
                                "UPDATE users SET password_salt = ?, password_hash = ? WHERE user_id = ?")) {
                            update.setString(1, salt);
                            update.setString(2, hash);
                            update.setInt(3, rs.getInt("user_id"));
                            update.executeUpdate();
                        }
                    }
                    return;
                }
            }
        }

        String salt = EncryptionUtil.generateSalt();
        String hash = EncryptionUtil.hashPassword(initialPassword, salt);
        String insertSql = """
                INSERT INTO users (username, full_name, email, department, role, password_salt, password_hash, virtual_ip, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (PreparedStatement stmt = conn.prepareStatement(insertSql)) {
            stmt.setString(1, username);
            stmt.setString(2, fullName);
            stmt.setString(3, email);
            stmt.setString(4, dept);
            stmt.setString(5, role);
            stmt.setString(6, salt);
            stmt.setString(7, hash);
            stmt.setString(8, virtualIp);
            stmt.setBoolean(9, active);
            stmt.executeUpdate();
        }
    }

    /** Result of authenticating a VPN client against MySQL. */
    public record AuthResult(boolean authenticated, boolean revoked, User user, String message) {
    }

    public AuthResult authenticate(String username, String password) throws SQLException, NoSuchAlgorithmException {
        String sql = """
                SELECT user_id, username, full_name, email, department, role,
                       password_salt, password_hash, virtual_ip, is_active, created_at
                FROM users
                WHERE username = ?
                """;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, username);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) {
                    return new AuthResult(false, false, null, "Unknown username");
                }
                String salt = rs.getString("password_salt");
                String hash = rs.getString("password_hash");
                boolean active = rs.getBoolean("is_active");
                User user = mapUser(rs);

                if (!EncryptionUtil.verifyPassword(password, salt, hash)) {
                    return new AuthResult(false, false, user, "Invalid password");
                }
                if (!active) {
                    return new AuthResult(false, true, user, "VPN access has been revoked by admin");
                }
                return new AuthResult(true, false, user, "Authenticated");
            }
        }
    }

    public List<User> listAllUsers() throws SQLException {
        String sql = """
                SELECT user_id, username, full_name, email, department, role,
                       virtual_ip, is_active, created_at
                FROM users
                ORDER BY user_id ASC
                """;
        List<User> users = new ArrayList<>();
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                users.add(mapUser(rs));
            }
        }
        return users;
    }

    public User createUser(String username, String fullName, String email,
                           String department, String role, String rawPassword,
                           boolean active) throws SQLException, NoSuchAlgorithmException {
        String virtualIp = allocateNextVirtualIp();
        String salt = EncryptionUtil.generateSalt();
        String hash = EncryptionUtil.hashPassword(rawPassword, salt);

        String sql = """
                INSERT INTO users (username, full_name, email, department, role, password_salt, password_hash, virtual_ip, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, username.trim());
            stmt.setString(2, fullName.trim());
            stmt.setString(3, email.trim());
            stmt.setString(4, department.trim());
            stmt.setString(5, role.toUpperCase());
            stmt.setString(6, salt);
            stmt.setString(7, hash);
            stmt.setString(8, virtualIp);
            stmt.setBoolean(9, active);
            stmt.executeUpdate();

            try (ResultSet keys = stmt.getGeneratedKeys()) {
                int id = keys.next() ? keys.getInt(1) : 0;
                return new User(id, username.trim(), fullName.trim(), email.trim(),
                        department.trim(), role.toUpperCase(), virtualIp, active, LocalDateTime.now());
            }
        }
    }

    public void setUserAccess(int userId, boolean active) throws SQLException {
        String sql = "UPDATE users SET is_active = ? WHERE user_id = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setBoolean(1, active);
            stmt.setInt(2, userId);
            stmt.executeUpdate();
        }
    }

    public void updateUserRoleAndDept(int userId, String role, String department) throws SQLException {
        String sql = "UPDATE users SET role = ?, department = ? WHERE user_id = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, role.toUpperCase());
            stmt.setString(2, department.trim());
            stmt.setInt(3, userId);
            stmt.executeUpdate();
        }
    }

    public void deleteUser(int userId) throws SQLException {
        String sql = "DELETE FROM users WHERE user_id = ?";
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, userId);
            stmt.executeUpdate();
        }
    }

    public void logConnectionEvent(Integer userId, String username, String clientIp,
                                   String virtualIp, String cipherSuite, String eventType,
                                   String status, long bytesSent, long bytesReceived,
                                   String notes) throws SQLException {
        String sql = """
                INSERT INTO connection_logs
                    (user_id, username, client_ip, virtual_ip, cipher_suite, event_type, status, bytes_sent, bytes_received, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (userId == null) {
                stmt.setNull(1, Types.INTEGER);
            } else {
                stmt.setInt(1, userId);
            }
            stmt.setString(2, username);
            stmt.setString(3, clientIp);
            stmt.setString(4, virtualIp);
            stmt.setString(5, cipherSuite);
            stmt.setString(6, eventType);
            stmt.setString(7, status);
            stmt.setLong(8, bytesSent);
            stmt.setLong(9, bytesReceived);
            stmt.setString(10, notes);
            stmt.executeUpdate();
        }
    }

    public List<ConnectionLog> listRecentLogs(int limit) throws SQLException {
        String sql = """
                SELECT log_id, user_id, username, client_ip, virtual_ip, cipher_suite,
                       event_type, status, bytes_sent, bytes_received, notes, event_time
                FROM connection_logs
                ORDER BY event_time DESC, log_id DESC
                LIMIT ?
                """;
        List<ConnectionLog> logs = new ArrayList<>();
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, limit);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Timestamp ts = rs.getTimestamp("event_time");
                    int uid = rs.getInt("user_id");
                    Integer userId = rs.wasNull() ? null : uid;
                    logs.add(new ConnectionLog(
                            rs.getLong("log_id"),
                            userId,
                            rs.getString("username"),
                            rs.getString("client_ip"),
                            rs.getString("virtual_ip"),
                            rs.getString("cipher_suite"),
                            rs.getString("event_type"),
                            rs.getString("status"),
                            rs.getLong("bytes_sent"),
                            rs.getLong("bytes_received"),
                            rs.getString("notes"),
                            ts != null ? ts.toLocalDateTime() : LocalDateTime.now()
                    ));
                }
            }
        }
        return logs;
    }

    public void storeEncryptedMessage(String sender, String target,
                                      String ivBase64, String ciphertextBase64,
                                      String sha256Digest) throws SQLException {
        String sql = """
                INSERT INTO encrypted_messages
                    (sender_username, recipient_target, iv_base64, ciphertext_base64, sha256_digest)
                VALUES (?, ?, ?, ?, ?)
                """;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, sender);
            stmt.setString(2, target);
            stmt.setString(3, ivBase64);
            stmt.setString(4, ciphertextBase64);
            stmt.setString(5, sha256Digest);
            stmt.executeUpdate();
        }
    }

    public Optional<User> findByUsername(String username) throws SQLException {
        String sql = """
                SELECT user_id, username, full_name, email, department, role,
                       virtual_ip, is_active, created_at
                FROM users WHERE username = ?
                """;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setString(1, username);
            try (ResultSet rs = stmt.executeQuery()) {
                return rs.next() ? Optional.of(mapUser(rs)) : Optional.empty();
            }
        }
    }

    private String allocateNextVirtualIp() throws SQLException {
        String prefix = VpnConfig.getSubnetPrefix();
        String sql = "SELECT virtual_ip FROM users";
        int maxOctet = 10;
        try (Connection conn = getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                String ip = rs.getString("virtual_ip");
                if (ip != null && ip.startsWith(prefix)) {
                    String tail = ip.substring(prefix.length());
                    try {
                        int octet = Integer.parseInt(tail);
                        if (octet > maxOctet) {
                            maxOctet = octet;
                        }
                    } catch (NumberFormatException ignored) {
                    }
                }
            }
        }
        return prefix + Math.min(maxOctet + 1, 254);
    }

    private User mapUser(ResultSet rs) throws SQLException {
        Timestamp ts = rs.getTimestamp("created_at");
        return new User(
                rs.getInt("user_id"),
                rs.getString("username"),
                rs.getString("full_name"),
                rs.getString("email"),
                rs.getString("department"),
                rs.getString("role"),
                rs.getString("virtual_ip"),
                rs.getBoolean("is_active"),
                ts != null ? ts.toLocalDateTime() : LocalDateTime.now()
        );
    }
}
