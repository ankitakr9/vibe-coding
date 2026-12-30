# Crime Records Management System (CRMS)

A secure web application for managing **crime records, FIRs, and citizen complaints**, built strictly with:

- **Java 21 & Spring Boot 3.3.5**
- **MySQL 8**
- **Hibernate ORM / Spring Data JPA**
- **Spring Security 6** (BCrypt hashing, CSRF protection, Role-Based Access Control)
- **Thymeleaf** (server-side HTML templates + Spring Security dialect)

## Prerequisites

- JDK 21+
- Apache Maven 3.9+
- MySQL 8.0+

## Quick Start

1. **Create the MySQL database**
   ```sql
   CREATE DATABASE crime_records_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. **Configure database credentials** (set environment variables or update `src/main/resources/application.properties`):
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/crime_records_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC"
   export DB_USERNAME="root"
   export DB_PASSWORD="your_mysql_password"
   ```

3. **Run the application**
   ```bash
   mvn spring-boot:run
   ```

4. **Open in browser**
   - URL: `http://localhost:8080`
   - Tables are created via Hibernate / `schema.sql`, and initial demo accounts and records are seeded automatically by `DataInitializer` with BCrypt-encoded passwords.

## Default Seeded Accounts (Local Development Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| `ROLE_ADMIN` | `admin@crms.gov` | `Admin@1234` |
| `ROLE_USER` | `citizen@crms.gov` | `Citizen@1234` |

Change these credentials before deploying to any shared or production environment.

## Key Modules & Routes

- **Authentication**: `/login`, `/register`, `/logout`
- **Admin Module (`ROLE_ADMIN` only)**:
  - `/admin/dashboard` — summary metrics and recent activity
  - `/admin/crimes` — full CRUD for crime records
  - `/admin/firs` — issue, edit, and delete FIRs linked to crime records
  - `/admin/complaints` — review citizen complaints, update status, and convert accepted complaints into official FIRs
  - `/admin/audit-logs` — immutable security & CRUD audit trail
- **Citizen Module (`ROLE_USER` or `ROLE_ADMIN`)**:
  - `/citizen/dashboard` — view filed complaints and current statuses
  - `/citizen/complaints/new` — file a new complaint
  - `/citizen/complaints/{id}` — view complaint details and linked FIR reference
- **Search**:
  - `/search?q=...` — search crime records and FIRs by Case ID, FIR number, title, category, or location using parameterized JPQL queries.
