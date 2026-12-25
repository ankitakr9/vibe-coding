-- OfficeVPN MySQL 8.x Schema
-- Strictly designed for Core Java JDBC (PreparedStatement) integration.

CREATE DATABASE IF NOT EXISTS office_vpn
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE office_vpn;

-- 1. Authorized Office Users & Access Control
CREATE TABLE IF NOT EXISTS users (
    user_id        INT AUTO_INCREMENT PRIMARY KEY,
    username       VARCHAR(64)  NOT NULL UNIQUE,
    full_name      VARCHAR(120) NOT NULL,
    email          VARCHAR(160) NOT NULL UNIQUE,
    department     VARCHAR(80)  NOT NULL DEFAULT 'General',
    role           ENUM('ADMIN', 'USER') NOT NULL DEFAULT 'USER',
    password_salt  VARCHAR(64)  NOT NULL,
    password_hash  VARCHAR(128) NOT NULL,
    virtual_ip     VARCHAR(15)  NOT NULL UNIQUE,
    is_active      BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_active (is_active),
    INDEX idx_users_role (role)
);

-- 2. VPN Socket Connection & Security Event Logs
CREATE TABLE IF NOT EXISTS connection_logs (
    log_id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NULL,
    username        VARCHAR(64) NOT NULL,
    client_ip       VARCHAR(45) NOT NULL,
    virtual_ip      VARCHAR(15) NULL,
    cipher_suite    VARCHAR(64) NOT NULL DEFAULT 'AES-256-GCM / RSA-2048',
    event_type      ENUM('CONNECTED', 'DISCONNECTED', 'AUTH_FAILED', 'ACCESS_REVOKED', 'KICKED') NOT NULL,
    status          ENUM('SUCCESS', 'DENIED', 'CLOSED') NOT NULL,
    bytes_sent      BIGINT      NOT NULL DEFAULT 0,
    bytes_received  BIGINT      NOT NULL DEFAULT 0,
    notes           VARCHAR(255) NULL,
    event_time      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_logs_user
        FOREIGN KEY (user_id) REFERENCES users(user_id)
        ON DELETE SET NULL,
    INDEX idx_logs_event_time (event_time DESC),
    INDEX idx_logs_username (username),
    INDEX idx_logs_event_type (event_type)
);

-- 3. Encrypted Office Tunnel Messages (Stored strictly as ciphertext + IV)
CREATE TABLE IF NOT EXISTS encrypted_messages (
    message_id        BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_username   VARCHAR(64) NOT NULL,
    recipient_target  VARCHAR(64) NOT NULL, -- username or 'BROADCAST'
    iv_base64         VARCHAR(64) NOT NULL,
    ciphertext_base64 TEXT        NOT NULL,
    sha256_digest     VARCHAR(64) NOT NULL,
    sent_at           TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_messages_sent_at (sent_at DESC),
    INDEX idx_messages_target (recipient_target)
);

-- 4. Seed Default Office Accounts (SHA-256 salted hashes generated with EncryptionUtil)
-- Salt + Password pairs (for local lab testing only — rotate passwords immediately):
--   admin        / Admin@123
--   aarav.sharma / Office@2026
--   priya.nair   / Office@2026
--   rohan.verma  / Office@2026
--
-- Precomputed with Base64(SHA-256(Base64Decode(salt) || UTF8(password))):
-- Note: On first boot, DatabaseManager.seedDefaultUsersIfEmpty() also seeds these
-- cleanly via EncryptionUtil.hashPassword() so hashes always match Java's exact encoder.

INSERT INTO users (username, full_name, email, department, role, password_salt, password_hash, virtual_ip, is_active)
VALUES
    ('admin', 'Meera Kulkarni', 'meera.kulkarni@office.local', 'IT Security', 'ADMIN',
     'T2ZmaWNlVlBOU2FsdDAxIQ==', 'PLACEHOLDER_SEED_ON_BOOT', '10.8.0.10', TRUE)
ON DUPLICATE KEY UPDATE username = username;
