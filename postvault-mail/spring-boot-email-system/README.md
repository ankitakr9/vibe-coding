# PostVault Email System (Spring Boot)

A secure email management web application built strictly with:
- **Java 17 & Spring Boot 3.3**
- **JavaMail API (Jakarta Mail)** for SMTP sending and POP3 inbox retrieval
- **MySQL 8** database
- **Hibernate ORM (Spring Data JPA)**
- **Thymeleaf** server-side HTML templates
- **Spring Security 6** (BCrypt-12 password hashing, CSRF protection, CSP headers, session fixation defense, RBAC)

## Prerequisites
- JDK 17+
- Apache Maven 3.9+
- MySQL 8.0+
- An SMTP / POP3 mailbox (for example Gmail with App Password, Fastmail, or a local GreenMail/MailHog server for testing)

## Local Setup

1. Create the MySQL database and dedicated user:
   ```sql
   CREATE DATABASE postvault_mail CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'postvault_app'@'localhost' IDENTIFIED BY 'replace_with_strong_db_password';
   GRANT ALL PRIVILEGES ON postvault_mail.* TO 'postvault_app'@'localhost';
   FLUSH PRIVILEGES;
   ```

2. Generate an AES-256-GCM encryption key for encrypting email bodies stored in MySQL:
   ```bash
   openssl rand -base64 32
   ```

3. Export environment variables from `.env.example`:
   ```bash
   export DB_USERNAME=postvault_app
   export DB_PASSWORD=replace_with_strong_db_password
   export MAIL_SMTP_HOST=smtp.example.com
   export MAIL_SMTP_PORT=587
   export MAIL_SMTP_USERNAME=your-account@example.com
   export MAIL_SMTP_PASSWORD=your-app-password
   export MAIL_POP3_HOST=pop.example.com
   export MAIL_POP3_PORT=995
   export MAIL_POP3_USERNAME=your-account@example.com
   export MAIL_POP3_PASSWORD=your-app-password
   export APP_MAIL_ENCRYPTION_KEY=<base64-32-byte-key>
   ```

4. Build and run:
   ```bash
   mvn spring-boot:run
   ```

5. Open `http://localhost:8080`. On first run (when the `users` table is empty), you will be routed to `/setup` to create the initial `ADMIN` account securely.

## Security Architecture
- **Password Storage**: Salted `BCryptPasswordEncoder` with cost factor 12.
- **Email History at Rest**: Message bodies are encrypted with `AES/GCM/NoPadding` (256-bit key, random 12-byte IV per message) before Hibernate persists them to MySQL.
- **Header Injection Prevention**: CRLF characters (`\r`, `\n`) are stripped and addresses are validated with `InternetAddress.validate()`.
- **XSS & CSP Protection**: All Thymeleaf views use `th:text` escaping exclusively alongside a strict Content Security Policy.
- **Authorization**: `/admin/**` requires `ROLE_ADMIN`. Every message view and delete action verifies ownership against the authenticated user.
- **CSRF**: Spring Security CSRF tokens are enforced on every state-changing `POST` route.
