# 📧 PostVault Mail | Secure Email Management System

### Secure. Encrypt. Communicate. Protect.

PostVault Mail is a security-focused, full-stack email management application developed using **Java 17, Spring Boot, JavaMail API, MySQL, Hibernate, Thymeleaf, and Spring Security**.

The application allows users to manage their email communication through SMTP and POP3 protocols while protecting sensitive email content using AES-256-GCM encryption.

It combines email management, secure authentication, role-based access control, encryption, and administrative monitoring in one application.

---

## 📸 Screenshots

### 1. Dashboard & Mailbox

![PostVault Mail Dashboard](./docs/screenshots/dashboard.png)

### 2. Email Management

![PostVault Mail Email Management](./docs/screenshots/email-management.png)

---

## 🚀 Key Features

### 📩 Email Management

- Compose and send emails using SMTP.
- Retrieve incoming emails using POP3/POP3S.
- Manage Inbox, Sent, and Trash folders.
- Search stored email history.
- Track read and unread messages.
- Prevent duplicate incoming emails using Message-ID detection.

### 🔐 Authentication & Security

- Secure user registration and login.
- Password hashing using BCrypt.
- AES-256-GCM encryption for email bodies.
- Environment-variable-based configuration for sensitive credentials.
- CSRF protection using Spring Security.
- Secure session management.
- Protection against email header injection.
- Content Security Policy (CSP) security headers.
- User-specific email ownership validation.

### 👨‍💼 Admin Dashboard

- Manage registered user accounts.
- Enable or disable user accounts.
- Manage user roles.
- Monitor security-related activities.
- Maintain audit logs for important application events.

---

## 🛠️ Technology Stack

| Category          | Technologies                |
| ----------------- | --------------------------- |
| Backend           | Java 17, Spring Boot 3.3    |
| Email Integration | JavaMail API (Jakarta Mail) |
| Frontend          | Thymeleaf, HTML, CSS        |
| Database          | MySQL 8                     |
| ORM               | Hibernate, Spring Data JPA  |
| Security          | Spring Security 6           |
| Authentication    | BCrypt                      |
| Encryption        | AES-256-GCM                 |
| Build Tool        | Maven                       |
| Email Protocols   | SMTP, POP3, POP3S           |

---

## 🏗️ Application Architecture

The application follows a layered MVC architecture with separation of responsibilities.

```text
                 CLIENT / BROWSER
                        |
                        ▼
              THYMELEAF VIEW LAYER
                        |
                        ▼
              SPRING SECURITY 6
              Authentication
              Authorization
              CSRF Protection
                        |
                        ▼
                MVC CONTROLLERS
               /       |        \
              /        |         \
       AuthController MailController AdminController
              \        |         /
               \       |        /
                        ▼
                  SERVICE LAYER
              /        |         \
             /         |          \
       UserService MailService CryptoService
                        |
                 AuditLogService
                        |
                        ▼
               REPOSITORY LAYER
                        |
                        ▼
                 HIBERNATE / JPA
                        |
                        ▼
                   MYSQL 8
                        |
           ┌────────────┼────────────┐
           ▼            ▼            ▼
         USERS     EMAIL_MESSAGES  SECURITY_AUDIT_LOGS
```

### Architecture Responsibilities

**1. Presentation Layer**

- Thymeleaf templates render the user interface.
- Users interact with login, registration, mailbox, email composition, and administration pages.

**2. Security Layer**

- Spring Security handles authentication and authorization.
- BCrypt protects user passwords.
- CSRF tokens protect state-changing requests.
- Role-based access control protects administrative endpoints.

**3. Controller Layer**

- `AuthController`: Handles registration, login, and initial setup.
- `MailController`: Handles mailbox operations, email composition, sending, and synchronization.
- `AdminController`: Handles administrative account management.

**4. Service Layer**

- `UserService`: Manages user accounts and roles.
- `MailService`: Handles SMTP sending and POP3 email retrieval.
- `CryptoService`: Encrypts and decrypts email bodies.
- `AuditLogService`: Records important application activities.

**5. Repository Layer**

- Spring Data JPA repositories handle database operations.
- Hibernate manages object-relational mapping.

**6. Database Layer**

- MySQL stores user accounts, encrypted email messages, and security audit logs.

---

## 🗄️ Database Design

The application uses three main MySQL tables.

### 1. users

Stores user account information and access roles.

| Column        | Description                |
| ------------- | -------------------------- |
| id            | Primary key                |
| full_name     | User's full name           |
| email         | Unique login email         |
| password_hash | BCrypt password hash       |
| role          | USER or ADMIN              |
| enabled       | Account activation status  |
| created_at    | Account creation timestamp |
| last_login_at | Last successful login      |

### 2. email_messages

Stores email metadata and encrypted email content.

| Column              | Description                             |
| ------------------- | --------------------------------------- |
| id                  | Primary key                             |
| owner_user_id       | Foreign key referencing users           |
| folder              | INBOX, SENT, or TRASH                   |
| sender_address      | Sender email address                    |
| recipient_address   | Recipient email address                 |
| cc_addresses        | CC recipients                           |
| subject             | Email subject                           |
| body_encrypted      | AES-256-GCM encrypted email body        |
| message_uid         | Message-ID used for duplicate detection |
| protocol_used       | SMTP or POP3                            |
| delivery_status     | SENT or RECEIVED                        |
| is_read             | Read/unread status                      |
| sent_or_received_at | Email timestamp                         |

### 3. security_audit_logs

Stores security-related application activities.

| Column      | Description                |
| ----------- | -------------------------- |
| id          | Primary key                |
| actor_email | User performing the action |
| action      | Activity type              |
| details     | Activity description       |
| created_at  | Activity timestamp         |

### Database Relationships

```text
        USERS
          |
          | 1
          |
          | N
          ▼
    EMAIL_MESSAGES


    SECURITY_AUDIT_LOGS
       (Independent table)
```

One user can own multiple email messages.

The audit log is intentionally independent of the user foreign-key relationship to preserve audit history.

---

## 🔒 Security Implementation

Security is one of the primary design considerations of PostVault Mail.

| Security Mechanism          | Implementation                                   |
| --------------------------- | ------------------------------------------------ |
| Password Protection         | BCrypt with cost factor 12                       |
| Email Encryption            | AES-256-GCM                                      |
| Email Transmission          | SMTP with STARTTLS                               |
| Incoming Email Retrieval    | POP3S                                            |
| SQL Injection Protection    | Parameterized JPA queries                        |
| CSRF Protection             | Spring Security CSRF tokens                      |
| XSS Protection              | Thymeleaf `th:text` escaping                     |
| Header Injection Protection | CR/LF sanitization                               |
| Authorization               | Role-Based Access Control                        |
| Session Security            | HttpOnly cookies and session fixation protection |
| Audit Monitoring            | Security audit logs                              |

Email bodies are encrypted before being stored in MySQL and decrypted when accessed by their authorized owner.

---

## ⚙️ Email Communication Workflow

### Sending Emails

```text
User
 |
 ▼
Compose Email
 |
 ▼
Input Validation
 |
 ▼
MailController
 |
 ▼
MailService
 |
 ▼
SMTP / STARTTLS
 |
 ▼
Recipient Mail Server

        |
        ▼
Encrypt Email Body
        |
        ▼
Save Email Metadata
        |
        ▼
MySQL Database
```

### Receiving Emails

```text
POP3S Mail Server
        |
        ▼
MailService
        |
        ▼
Retrieve Incoming Emails
        |
        ▼
Extract Message-ID
        |
        ▼
Check Duplicate Messages
        |
        ▼
Encrypt Email Body
        |
        ▼
Save to MySQL
        |
        ▼
Display in Inbox
```

---

## 📂 Project Structure

```text
PostVault-Mail/
│
├── docs/
│   └── screenshots/
│       ├── dashboard.png
│       └── email-management.png
│
├── src/
│   └── main/
│       ├── java/
│       │   └── .../
│       │       ├── controller/
│       │       ├── service/
│       │       ├── repository/
│       │       ├── model/
│       │       ├── config/
│       │       └── security/
│       │
│       └── resources/
│           ├── templates/
│           ├── static/
│           └── schema.sql
│
├── .env.example
├── pom.xml
└── README.md
```

---

## 💻 Local Installation & Setup

### Prerequisites

- Java 17 or later
- Maven
- MySQL 8
- SMTP-enabled email account
- POP3-enabled email account

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd PostVault-Mail
```

### 2. Configure Environment Variables

Use the provided `.env.example` as a reference.

Configure the required environment variables for:

- MySQL database connection.
- SMTP host, port, username, and password.
- POP3 host, port, username, and password.
- Admin bootstrap credentials.
- AES-256-GCM encryption key.

Never commit actual credentials or encryption keys to GitHub.

### 3. Configure MySQL

Create the database and configure the required connection settings using environment variables.

### 4. Run the Application

```bash
mvn clean install
```

```bash
mvn spring-boot:run
```

### 5. Open in Browser

```text
http://localhost:8080
```

Follow the initial administrator setup process when an administrator account has not yet been created.

---

## 🎯 Learning Outcomes

Through this project, I explored and implemented:

- Building layered applications using Spring Boot.
- Integrating Java applications with SMTP and POP3 protocols.
- Implementing authentication and authorization using Spring Security.
- Working with Hibernate and Spring Data JPA.
- Designing relational database schemas.
- Implementing AES-256-GCM encryption.
- Protecting applications against common web security vulnerabilities.
- Managing user-specific data access.
- Implementing audit logging and administrative functionality.

---

## 🔮 Future Enhancements

- IMAP support for multi-device mailbox synchronization.
- Asynchronous email processing using message queues.
- Secure email attachment management.
- OAuth2/XOAUTH2 authentication for email providers.
- Database migration management using Flyway.
- Improved monitoring and production deployment.

---

## 👩‍💻 About the Developer

**Ankita Kumari**

MCA Graduate | Java Full Stack Developer

Currently building practical projects and strengthening my backend development skills using Java, Spring Boot, Hibernate, SQL, and modern web technologies.

GitHub: [ankitakr9](https://github.com/ankitakr9)

---

⭐ If you find this project interesting, feel free to explore the source code!
