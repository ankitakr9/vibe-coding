package com.officevpn.network;

import com.officevpn.config.VpnConfig;
import com.officevpn.db.DatabaseManager;
import com.officevpn.model.User;
import com.officevpn.model.VpnPacket;
import com.officevpn.security.EncryptionUtil;

import javax.crypto.SecretKey;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.SocketException;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.KeyPair;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicLong;
import java.util.function.Consumer;

/**
 * Multi-threaded Core Java TCP ServerSocket VPN Hub.
 *
 * Handshake sequence per client socket:
 *   1. Server -> Client : SERVER_HELLO (RSA-2048 Public Key Base64)
 *   2. Client -> Server : KEY_EXCHANGE (AES-256 Session Key encrypted with Server RSA Public Key)
 *   3. Server -> Client : AUTH_CHALLENGE (AES-256-GCM encrypted nonce)
 *   4. Client -> Server : LOGIN (AES-256-GCM encrypted "username\npassword")
 *   5. Server verifies credentials & active flag in MySQL, assigns virtual IP, logs event.
 */
public class VpnServer {
    public static final String CIPHER_SUITE = "AES-256-GCM / RSA-2048";

    private final int port;
    private final DatabaseManager dbManager;
    private final KeyPair rsaKeyPair;
    private final ExecutorService clientPool = Executors.newCachedThreadPool();
    private final ConcurrentHashMap<String, ClientHandler> activeClients = new ConcurrentHashMap<>();

    private volatile boolean running = false;
    private ServerSocket serverSocket;
    private Consumer<String> eventListener = msg -> System.out.println("[VpnServer] " + msg);
    private Runnable onSessionsChanged = () -> { };

    public record ActiveSession(
            String username,
            String fullName,
            String virtualIp,
            String clientIp,
            LocalDateTime connectedAt,
            long bytesSent,
            long bytesReceived
    ) {
    }

    public VpnServer(int port, DatabaseManager dbManager) throws GeneralSecurityException {
        this.port = port;
        this.dbManager = dbManager;
        this.rsaKeyPair = EncryptionUtil.generateRsaKeyPair();
    }

    public void setEventListener(Consumer<String> eventListener) {
        this.eventListener = eventListener != null ? eventListener : msg -> { };
    }

    public void setOnSessionsChanged(Runnable onSessionsChanged) {
        this.onSessionsChanged = onSessionsChanged != null ? onSessionsChanged : () -> { };
    }

    public boolean isRunning() {
        return running;
    }

    public int getPort() {
        return port;
    }

    public void start() throws IOException {
        if (running) {
            return;
        }
        serverSocket = new ServerSocket(port);
        running = true;
        emit("VPN Socket Server started on TCP port " + port + " (" + CIPHER_SUITE + ")");

        Thread acceptThread = new Thread(() -> {
            while (running) {
                try {
                    Socket socket = serverSocket.accept();
                    socket.setTcpNoDelay(true);
                    ClientHandler handler = new ClientHandler(socket);
                    clientPool.submit(handler);
                } catch (SocketException ex) {
                    if (running) {
                        emit("Accept socket closed unexpectedly: " + ex.getMessage());
                    }
                    break;
                } catch (IOException ex) {
                    emit("I/O error accepting client: " + ex.getMessage());
                }
            }
        }, "vpn-accept-loop");
        acceptThread.setDaemon(true);
        acceptThread.start();
    }

    public void stop() {
        running = false;
        for (ClientHandler handler : activeClients.values()) {
            handler.kick("Server shutting down");
        }
        activeClients.clear();
        if (serverSocket != null && !serverSocket.isClosed()) {
            try {
                serverSocket.close();
            } catch (IOException ignored) {
            }
        }
        clientPool.shutdownNow();
        emit("VPN Socket Server stopped.");
        onSessionsChanged.run();
    }

    public boolean kickUser(String username, String reason) {
        ClientHandler handler = activeClients.get(username);
        if (handler != null) {
            handler.kick(reason);
            return true;
        }
        return false;
    }

    public List<ActiveSession> getActiveSessions() {
        Collection<ClientHandler> values = activeClients.values();
        return values.stream()
                .map(ClientHandler::toSessionSnapshot)
                .toList();
    }

    private void emit(String message) {
        eventListener.accept(message);
    }

    private final class ClientHandler implements Runnable {
        private final Socket socket;
        private final String clientIp;
        private final AtomicLong bytesSent = new AtomicLong();
        private final AtomicLong bytesReceived = new AtomicLong();
        private final LocalDateTime connectedAt = LocalDateTime.now();

        private DataInputStream in;
        private DataOutputStream out;
        private SecretKey sessionKey;
        private User authenticatedUser;
        private volatile boolean active = true;
        private volatile boolean kicked = false;

        ClientHandler(Socket socket) {
            this.socket = socket;
            this.clientIp = socket.getInetAddress().getHostAddress();
        }

        @Override
        public void run() {
            try {
                in = new DataInputStream(socket.getInputStream());
                out = new DataOutputStream(socket.getOutputStream());

                // Step 1: Send server RSA-2048 public key
                String pubKeyB64 = EncryptionUtil.encodePublicKey(rsaKeyPair.getPublic());
                sendRaw(new VpnPacket("SERVER_HELLO", "SERVER", clientIp, "", pubKeyB64, "", System.currentTimeMillis()));

                // Step 2: Receive RSA-wrapped AES-256 session key
                VpnPacket keyPacket = readRaw();
                if (!"KEY_EXCHANGE".equals(keyPacket.getType())) {
                    emit("Rejected " + clientIp + ": expected KEY_EXCHANGE");
                    return;
                }
                sessionKey = EncryptionUtil.unwrapAesKey(keyPacket.getPayloadBase64(), rsaKeyPair.getPrivate());

                // Step 3: Send encrypted AUTH_CHALLENGE
                String nonce = EncryptionUtil.generateSalt();
                sendEncrypted("AUTH_CHALLENGE", "SERVER", clientIp, nonce);

                // Step 4: Receive encrypted LOGIN credentials
                VpnPacket loginPacket = readRaw();
                if (!"LOGIN".equals(loginPacket.getType())) {
                    emit("Rejected " + clientIp + ": expected LOGIN");
                    return;
                }
                String creds = EncryptionUtil.decryptAesGcm(
                        loginPacket.getIvBase64(),
                        loginPacket.getPayloadBase64(),
                        sessionKey
                );
                String[] lines = creds.split("\n", 2);
                if (lines.length != 2) {
                    sendEncrypted("AUTH_DENIED", "SERVER", clientIp, "Malformed credentials");
                    return;
                }
                String username = lines[0].trim();
                String password = lines[1];

                DatabaseManager.AuthResult auth = dbManager.authenticate(username, password);
                if (!auth.authenticated()) {
                    String eventType = auth.revoked() ? "ACCESS_REVOKED" : "AUTH_FAILED";
                    safeLog(auth.user() != null ? auth.user().getUserId() : null,
                            username, null, eventType, "DENIED", auth.message());
                    sendEncrypted("AUTH_DENIED", "SERVER", username, auth.message());
                    emit("Denied login for " + username + " from " + clientIp + ": " + auth.message());
                    return;
                }

                authenticatedUser = auth.user();
                ClientHandler previous = activeClients.put(authenticatedUser.getUsername(), this);
                if (previous != null) {
                    previous.kick("Signed in from another location");
                }

                safeLog(authenticatedUser.getUserId(), authenticatedUser.getUsername(),
                        authenticatedUser.getVirtualIp(), "CONNECTED", "SUCCESS",
                        "RSA-2048 + AES-256-GCM handshake complete");

                sendEncrypted("AUTH_OK", "SERVER", authenticatedUser.getUsername(),
                        authenticatedUser.getVirtualIp() + "|" + authenticatedUser.getFullName() + "|" + CIPHER_SUITE);
                emit("Tunnel established: " + authenticatedUser.getUsername()
                        + " (" + authenticatedUser.getVirtualIp() + " <- " + clientIp + ")");
                onSessionsChanged.run();

                broadcastUserList();

                // Step 5: Relay encrypted office messages over the socket
                while (active && running) {
                    VpnPacket packet = readRaw();
                    switch (packet.getType()) {
                        case "MSG" -> handleMessagePacket(packet);
                        case "PING" -> sendEncrypted("PONG", "SERVER", authenticatedUser.getUsername(), "OK");
                        case "LOGOUT" -> {
                            active = false;
                            emit("Graceful disconnect: " + authenticatedUser.getUsername());
                        }
                        default -> emit("Ignored unknown frame type: " + packet.getType());
                    }
                }
            } catch (EOFException | SocketException ex) {
                if (authenticatedUser != null && !kicked) {
                    emit("Socket closed for " + authenticatedUser.getUsername());
                }
            } catch (GeneralSecurityException ex) {
                emit("Security/encryption failure for " + clientIp + ": " + ex.getMessage());
            } catch (SQLException ex) {
                emit("MySQL error for " + clientIp + ": " + ex.getMessage());
            } catch (IOException ex) {
                emit("I/O error for " + clientIp + ": " + ex.getMessage());
            } finally {
                cleanup();
            }
        }

        private void handleMessagePacket(VpnPacket packet) throws GeneralSecurityException, IOException {
            String plaintext = EncryptionUtil.decryptAesGcm(
                    packet.getIvBase64(),
                    packet.getPayloadBase64(),
                    sessionKey
            );
            String target = packet.getTarget().isBlank() ? "BROADCAST" : packet.getTarget();

            // Persist strictly encrypted ciphertext (never plaintext) in MySQL
            try {
                dbManager.storeEncryptedMessage(
                        authenticatedUser.getUsername(),
                        target,
                        packet.getIvBase64(),
                        packet.getPayloadBase64(),
                        packet.getDigestHex()
                );
            } catch (SQLException ex) {
                emit("Failed to archive encrypted message: " + ex.getMessage());
            }

            if ("BROADCAST".equalsIgnoreCase(target)) {
                for (ClientHandler peer : activeClients.values()) {
                    peer.sendEncrypted("MSG", authenticatedUser.getUsername(), "BROADCAST", plaintext);
                }
            } else {
                ClientHandler recipient = activeClients.get(target);
                if (recipient != null) {
                    recipient.sendEncrypted("MSG", authenticatedUser.getUsername(), target, plaintext);
                    sendEncrypted("MSG", authenticatedUser.getUsername(), target, plaintext);
                } else {
                    sendEncrypted("SYSTEM", "SERVER", authenticatedUser.getUsername(),
                            "Recipient '" + target + "' is currently offline.");
                }
            }
            onSessionsChanged.run();
        }

        private void broadcastUserList() {
            String joined = String.join(",", activeClients.keySet());
            for (ClientHandler peer : activeClients.values()) {
                try {
                    peer.sendEncrypted("PEERS", "SERVER", peer.authenticatedUser.getUsername(), joined);
                } catch (Exception ignored) {
                }
            }
        }

        private synchronized void sendRaw(VpnPacket packet) throws IOException {
            String frame = packet.encode();
            bytesSent.addAndGet(frame.getBytes(StandardCharsets.UTF_8).length);
            out.writeUTF(frame);
            out.flush();
        }

        private VpnPacket readRaw() throws IOException {
            String frame = in.readUTF();
            bytesReceived.addAndGet(frame.getBytes(StandardCharsets.UTF_8).length);
            return VpnPacket.decode(frame);
        }

        private synchronized void sendEncrypted(String type, String sender, String target, String plaintext)
                throws GeneralSecurityException, IOException {
            EncryptionUtil.EncryptedPayload enc = EncryptionUtil.encryptAesGcm(plaintext, sessionKey);
            VpnPacket packet = new VpnPacket(
                    type, sender, target,
                    enc.ivBase64(), enc.ciphertextBase64(), enc.sha256DigestHex(),
                    System.currentTimeMillis()
            );
            sendRaw(packet);
        }

        void kick(String reason) {
            kicked = true;
            active = false;
            try {
                if (sessionKey != null && out != null) {
                    sendEncrypted("KICKED", "SERVER",
                            authenticatedUser != null ? authenticatedUser.getUsername() : clientIp, reason);
                }
            } catch (Exception ignored) {
            }
            try {
                socket.close();
            } catch (IOException ignored) {
            }
        }

        private void safeLog(Integer userId, String username, String virtualIp,
                             String eventType, String status, String notes) {
            try {
                dbManager.logConnectionEvent(
                        userId, username, clientIp, virtualIp,
                        CIPHER_SUITE, eventType, status,
                        bytesSent.get(), bytesReceived.get(), notes
                );
            } catch (SQLException ex) {
                emit("Failed to write connection log: " + ex.getMessage());
            }
        }

        private void cleanup() {
            if (authenticatedUser != null) {
                activeClients.remove(authenticatedUser.getUsername(), this);
                safeLog(
                        authenticatedUser.getUserId(),
                        authenticatedUser.getUsername(),
                        authenticatedUser.getVirtualIp(),
                        kicked ? "KICKED" : "DISCONNECTED",
                        "CLOSED",
                        kicked ? "Terminated by administrator" : "Session ended cleanly"
                );
                broadcastUserList();
                onSessionsChanged.run();
            }
            try {
                socket.close();
            } catch (IOException ignored) {
            }
        }

        ActiveSession toSessionSnapshot() {
            return new ActiveSession(
                    authenticatedUser.getUsername(),
                    authenticatedUser.getFullName(),
                    authenticatedUser.getVirtualIp(),
                    clientIp,
                    connectedAt,
                    bytesSent.get(),
                    bytesReceived.get()
            );
        }
    }

    /** Optional standalone headless entry point: mvn exec:java */
    public static void main(String[] args) throws Exception {
        int port = args.length > 0 ? Integer.parseInt(args[0]) : VpnConfig.getVpnPort();
        DatabaseManager db = new DatabaseManager();
        db.seedDefaultUsersIfNeeded();

        VpnServer server = new VpnServer(port, db);
        server.start();
        System.out.println("Press Ctrl+C to stop OfficeVPN Server.");
        Thread.currentThread().join();
    }
}
