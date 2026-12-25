# 🔐 OfficeVPN – Secure Office Communication System

OfficeVPN is a secure Virtual Private Network (VPN) application designed for internal office communication over untrusted networks. It allows authorized employees to establish encrypted client-server connections and exchange messages securely, while administrators manage user access, monitor active sessions, terminate connections, and review security audit logs.

The project contains two implementations:

- **Pure Java Desktop Application:** A JavaFX-based application using Core Java, TCP Sockets, Java Security APIs, and MySQL JDBC.
- **Interactive Browser Workbench:** A browser-based environment that demonstrates the same encryption workflow, secure messaging, tamper detection, access management, and connection monitoring using Web Crypto API.

---

## 🚀 Key Features

### 🔒 Secure Communication
- RSA-2048 public-key encryption for session key exchange.
- AES-256-GCM authenticated encryption for message communication.
- Random 12-byte initialization vectors (IVs).
- Authentication tags to detect message tampering.
- SHA-256 packet digest verification.

### 👨‍💻 Employee Features
- Secure employee login.
- Encrypted direct messaging.
- Broadcast messaging.
- Virtual IP assignment.
- Real-time communication through TCP sockets.
- Ciphertext inspection to understand encrypted network traffic.

### 🛡️ Admin Features
- Admin authentication and dashboard.
- Create and manage employee accounts.
- Activate or revoke employee access.
- Monitor active VPN sessions.
- Disconnect or terminate active users.
- View connection history and security audit logs.
- Monitor connection status and data transfer information.

### 🖥️ Interactive Browser Workbench
- Browser-based encryption demonstration.
- RSA-2048 and AES-256-GCM handshake simulation.
- Encrypted messaging demonstration.
- Tamper detection.
- User access management.
- Connection log monitoring.
- Browser localStorage-based preview data.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| Java 17+ | Core application development |
| JavaFX 21 | Desktop user interface |
| Java Sockets | TCP client-server communication |
| ExecutorService | Multithreaded server handling |
| ConcurrentHashMap | Active session management |
| Java Security API | RSA encryption and SHA-256 |
| Java Cryptography Extension | AES-256-GCM encryption |
| MySQL 8 | Persistent database storage |
| JDBC | Database connectivity |
| PreparedStatement | SQL injection prevention |
| Maven | Dependency and build management |
| JavaScript | Browser workbench |
| Web Crypto API | Browser-side cryptographic operations |
| localStorage | Browser preview data storage |

---

## 🏗️ System Architecture

The Java desktop application follows a client-server architecture.

```text
                 ENCRYPTED TCP COMMUNICATION
                       Port: 9443

  ┌──────────────────────┐
  │     JavaFX Client    │
  │                      │
  │  Login Application   │
  │  Employee Workspace  │
  │  VpnClient.java      │
  └──────────┬───────────┘
             │
             │ RSA-2048 Key Exchange
             │ AES-256-GCM Encrypted Data
             │
             ▼
  ┌────────────────────────────┐
  │     Java Socket Server     │
  │                            │
  │       VpnServer.java       │
  │                            │
  │  RSA Key Pair Management   │
  │  Client Authentication     │
  │  Session Management        │
  │  Encrypted Message Relay   │
  │  Connection Monitoring    │
  └──────────────┬─────────────┘
                 │
                 │ JDBC
                 ▼
  ┌────────────────────────────┐
  │       MySQL Database       │
  │                            │
  │  users                     │
  │  connection_logs           │
  │  encrypted_messages        │
  └────────────────────────────┘

  ┌────────────────────────────┐
  │       Admin Console        │
  │                            │
  │  User Management           │
  │  Session Monitoring        │
  │  Access Revocation         │
  │  Audit Log Management      │
  └────────────────────────────┘
```

---

## 🔑 Secure Handshake & Communication Flow

1. **TCP Connection:** The client connects to the Java server using TCP on port `9443`.

2. **Server Hello:** The server provides its RSA-2048 public key to the client.

3. **Key Exchange:** The client generates a fresh AES-256 session key and encrypts it using the server's RSA public key.

4. **Authentication Challenge:** The server decrypts the session key and sends an encrypted random nonce.

5. **Employee Authentication:** The client submits encrypted login credentials.

6. **Database Verification:** The server verifies the employee's credentials and checks whether the account is active.

7. **Session Assignment:** Authorized employees receive a virtual IP address from the configured VPN subnet.

8. **Encrypted Messaging:** Employees exchange encrypted direct or broadcast messages.

9. **Audit Logging:** Connection events, disconnections, access revocations, and traffic information are recorded in MySQL.

---

## 🔐 Cryptographic Implementation

| Algorithm | Implementation |
|---|---|
| RSA | RSA-2048 |
| RSA Padding | RSA/ECB/OAEPWithSHA-256AndMGF1Padding |
| Symmetric Encryption | AES-256-GCM |
| AES Transformation | AES/GCM/NoPadding |
| IV Length | 12 Bytes |
| Authentication Tag | 128 Bits |
| Password Hashing | Salted SHA-256 |
| Digest Verification | SHA-256 |
| Random Generation | SecureRandom |

**Note:** This project is an educational security prototype. Production deployment would require additional security hardening, including authenticated server identity, a password-hashing algorithm designed for passwords such as Argon2id or bcrypt, and secure key management.

---

## 🗄️ Database Design

Database Name: `office_vpn`

The application uses three primary MySQL tables.

### 1. users

Stores employee accounts and access permissions.

| Column | Description |
|---|---|
| user_id | Unique user ID |
| username | Employee login username |
| full_name | Employee name |
| email | Office email address |
| department | Employee department |
| role | ADMIN or USER |
| password_salt | Individual password salt |
| password_hash | Stored password hash |
| virtual_ip | Assigned virtual IP |
| is_active | Account access status |
| created_at | Account creation timestamp |
| updated_at | Last update timestamp |

### 2. connection_logs

Stores VPN connection events and security audit information.

| Column | Description |
|---|---|
| log_id | Unique log ID |
| user_id | Associated employee ID |
| username | Username associated with the event |
| client_ip | Client IP address |
| virtual_ip | Assigned virtual IP |
| cipher_suite | Encryption algorithms used |
| event_type | Connection event |
| status | Event outcome |
| bytes_sent | Total bytes sent |
| bytes_received | Total bytes received |
| notes | Event description |
| event_time | Event timestamp |

### 3. encrypted_messages

Stores encrypted message information.

| Column | Description |
|---|---|
| message_id | Unique message ID |
| sender_username | Message sender |
| recipient_target | Recipient or BROADCAST |
| iv_base64 | Base64-encoded GCM IV |
| ciphertext_base64 | Encrypted message content |
| sha256_digest | Ciphertext digest |
| sent_at | Message timestamp |

**Important:** The message archive stores ciphertext rather than plaintext message content.

---

## 📸 Application Screenshots

### 1. Login Screen

![OfficeVPN Login](./docs/screenshots/01-login.png)

### 2. Employee Workspace

![Employee Workspace](./docs/screenshots/02-employee-workspace.png)

### 3. Admin Dashboard

![Admin Dashboard](./docs/screenshots/03-admin-dashboard.png)

### 4. Connection Logs

![Connection Logs](./docs/screenshots/04-connection-logs.png)

---

## ⚙️ Installation & Local Setup

### Prerequisites

Install the following software:

- JDK 17 or later
- Apache Maven
- MySQL Server 8
- MySQL Workbench (recommended)
- Node.js and npm (for the browser workbench)
- JavaFX-compatible desktop environment

### 1. Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

Navigate to the OfficeVPN project directory:

```bash
cd vibe-coding/OfficeVPN
```

### 2. Run the Browser Workbench

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL displayed in the terminal.

### 3. Configure MySQL

Open MySQL Workbench.

Execute the database script:

```text
office-vpn-java/sql/schema.sql
```

This creates the `office_vpn` database and the required tables.

### 4. Configure Database Credentials

Navigate to:

```text
office-vpn-java/
```

Copy the example configuration:

```bash
cp src/main/resources/db.properties.example src/main/resources/db.properties
```

Update the database username and password in `db.properties` according to your local MySQL configuration.

Do not commit your actual database password to GitHub.

### 5. Build the Java Application

Navigate to the Java project:

```bash
cd office-vpn-java
```

Build the project:

```bash
mvn clean package
```

### 6. Run the JavaFX Application

```bash
mvn javafx:run
```

The OfficeVPN desktop application should launch.

---

## 🧪 Testing the Application

After starting the Java application:

1. Log in using an administrator account.
2. Open the Admin Dashboard.
3. Start the VPN server.
4. Launch another client instance.
5. Log in using an authorized employee account.
6. Establish the encrypted TCP connection.
7. Exchange direct or broadcast messages.
8. Inspect encrypted message traffic.
9. Test employee access revocation.
10. Review connection and security audit logs.

---

## 📂 Project Structure

```text
OfficeVPN/
│
├── office-vpn-java/
│   ├── src/
│   │   └── main/
│   │       ├── java/
│   │       └── resources/
│   │
│   ├── sql/
│   │   └── schema.sql
│   │
│   ├── pom.xml
│   └── README.md
│
├── src/
│   └── Browser Workbench Source
│
├── docs/
│   └── screenshots/
│       ├── 01-login.png
│       ├── 02-employee-workspace.png
│       ├── 03-admin-dashboard.png
│       └── 04-connection-logs.png
│
├── package.json
├── README.md
└── .gitignore
```

---

## 🎯 Learning Outcomes

Through this project, I explored:

- Java TCP socket programming.
- Client-server communication.
- Multithreaded application development.
- JavaFX desktop application development.
- RSA public-key cryptography.
- AES authenticated encryption.
- Secure session key exchange.
- MySQL database integration using JDBC.
- PreparedStatement-based database operations.
- User authentication and role-based access control.
- Secure message transmission.
- Connection monitoring and audit logging.
- Browser cryptography using Web Crypto API.

---

## 🔮 Future Enhancements

- Implement operating-system-level VPN routing.
- Introduce stronger password hashing using Argon2id or bcrypt.
- Implement authenticated server identity and certificate validation.
- Add secure key rotation and session expiration.
- Introduce IM-based real-time notifications.
- Add automated security and integration testing.
- Improve connection monitoring and reporting.

---

## 👩‍💻 Developer

**Ankita Kumari**

Java Full Stack Developer | MCA Graduate

- GitHub: [ankitakr9](https://github.com/ankitakr9)
- Repository: [Vibe Coding](https://github.com/ankitakr9/vibe-coding)

---

⭐ If you find this project interesting, consider giving the repository a star!