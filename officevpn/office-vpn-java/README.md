# OfficeVPN — Core Java Socket VPN

A desktop Virtual Private Network (VPN) application for secure office communication built **strictly with the specified technology stack**:

- **Core Java** (JDK 17+)
- **Java Networking** (`java.net.ServerSocket`, `java.net.Socket`, `DataInputStream` / `DataOutputStream`)
- **Java Security / Encryption Libraries** (`javax.crypto.Cipher`, `KeyGenerator`, `GCMParameterSpec`, `java.security.KeyPairGenerator`, `MessageDigest`, `SecureRandom`)
- **MySQL Database** (`java.sql.*` JDBC with `mysql-connector-j`)
- **JavaFX** (`javafx-controls`, `javafx-graphics`, custom desktop CSS)

---

## Project Structure

```
office-vpn-java/
├── pom.xml
├── README.md
├── sql/
│   └── schema.sql
└── src/main/
    ├── java/com/officevpn/
    │   ├── config/VpnConfig.java
    │   ├── db/DatabaseManager.java
    │   ├── model/
    │   │   ├── ConnectionLog.java
    │   │   ├── User.java
    │   │   └── VpnPacket.java
    │   ├── network/
    │   │   ├── VpnClient.java
    │   │   └── VpnServer.java
    │   ├── security/EncryptionUtil.java
    │   └── ui/
    │       ├── AdminDashboardView.java
    │       ├── ClientWorkspaceView.java
    │       └── LoginApp.java
    └── resources/
        ├── db.properties.example
        └── styles.css
```

---

## 1. MySQL Setup

1. Start MySQL 8.x locally.
2. Execute the schema script:
   ```bash
   mysql -u root -p < sql/schema.sql
   ```
3. Copy `src/main/resources/db.properties.example` to `src/main/resources/db.properties` and set your MySQL password:
   ```properties
   db.url=jdbc:mysql://localhost:3306/office_vpn?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC
   db.user=root
   db.password=YOUR_PASSWORD
   vpn.host=127.0.0.1
   vpn.port=9443
   ```

Default lab accounts seeded automatically by `DatabaseManager.seedDefaultUsersIfNeeded()` on first launch:
| Username | Password | Role | Virtual IP | Access |
|---|---|---|---|---|
| `admin` | `Admin@123` | `ADMIN` | `10.8.0.10` | Active |
| `aarav.sharma` | `Office@2026` | `USER` | `10.8.0.11` | Active |
| `priya.nair` | `Office@2026` | `USER` | `10.8.0.12` | Active |
| `rohan.verma` | `Office@2026` | `USER` | `10.8.0.13` | Revoked |

---

## 2. Run with Maven (Recommended)

```bash
# Terminal 1: Launch JavaFX Login (can start Admin Console + embedded VPN Server)
mvn javafx:run

# Optional Terminal 2: Launch a second JavaFX instance to connect as an employee
mvn javafx:run

# Or run the VPN socket server headless without JavaFX:
mvn exec:java
```

---

## 3. Protocol & Encryption Flow

1. **TCP Connection** — Client opens a `java.net.Socket` to `ServerSocket` on port `9443`.
2. **SERVER_HELLO** — Server sends its generated RSA-2048 public key (X.509 Base64).
3. **KEY_EXCHANGE** — Client generates a unique AES-256 session key, wraps it using `RSA/ECB/OAEPWithSHA-256AndMGF1Padding`, and sends it to the server.
4. **AUTH_CHALLENGE & LOGIN** — Server sends an AES-256-GCM encrypted random nonce; client replies with AES-encrypted credentials.
5. **MySQL Verification** — `DatabaseManager` verifies the salted SHA-256 password hash in constant time (`MessageDigest.isEqual`) and checks `is_active = TRUE`.
6. **Encrypted Relay** — All office messages travel inside length-prefixed pipe-delimited frames (`TYPE|SENDER|TARGET|IV_B64|PAYLOAD_B64|SHA256_HEX|TIMESTAMP_MS`), avoiding unsafe `ObjectInputStream` deserialization.
7. **Audit Logging** — Every connect, failed auth, revoked attempt, admin kick, and disconnect is recorded in `connection_logs`.
