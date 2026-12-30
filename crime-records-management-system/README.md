# 🚔 Crime Records Management System (CRMS)

### Secure. Manage. Investigate. Protect.

The **Crime Records Management System (CRMS)** is a secure, role-based web application developed to simplify crime record management, First Information Report (FIR) administration, and citizen complaint processing.

The application provides a centralized platform where authorized law enforcement administrators can manage crime records, maintain FIR information, review citizen complaints, and monitor sensitive activities through an audit logging system.

Citizens can register, submit complaints online, and track their complaint status through a dedicated dashboard.

Built using **Java 21, Spring Boot 3.3.5, Spring Security 6, Hibernate ORM, Spring Data JPA, MySQL 8, and Thymeleaf**, the system demonstrates real-world backend development, authentication, authorization, database relationships, and secure application design.

---

## 🎯 Project Objectives

- Develop a centralized crime records management platform.
- Digitize crime record and FIR management.
- Enable citizens to submit complaints online.
- Provide complaint tracking through citizen dashboards.
- Implement secure authentication and role-based authorization.
- Protect sensitive records using ownership validation.
- Implement dynamic multi-criteria search functionality.
- Maintain audit logs for sensitive administrative activities.
- Explore Hibernate ORM and Spring Data JPA.
- Implement transactional business operations.
- Understand secure session management and CSRF protection.
- Build a maintainable application using layered architecture.

---

## ✨ Key Features

### 🔐 1. Authentication & Authorization

- Secure user login and registration.
- BCrypt password hashing with strength 12.
- Custom UserDetailsService implementation.
- Custom UserDetails authentication principal.
- Spring Security 6 integration.
- Role-Based Access Control (RBAC).
- Separate administrator and citizen access.
- CSRF protection.
- Session fixation protection.
- Single-session login restriction.
- Custom access-denied handling.
- Login and access-denied audit logging.

### 👮 2. Administrator Module

Administrators have access to the main crime records management functionality.

**Dashboard**
- Centralized administrative dashboard.
- Overview of crime records and FIRs.
- Citizen complaint monitoring.
- Access to administrative management modules.

**Crime Records Management**
- Create new crime records.
- View registered crime records.
- Update existing crime information.
- Delete crime records.
- Manage crime categories and severity.
- Maintain investigation status.
- Record incident locations and dates.
- Maintain assigned officer information.
- Store suspect details and relevant penal sections.

**FIR Management**
- Create and manage FIR records.
- Associate FIRs with crime records.
- Maintain police station information.
- Record filing dates and officer details.
- Track FIR status.

**Complaint Management**
- Review citizen complaints.
- Update complaint status.
- Add administrative remarks.
- Approve or reject complaints.
- Escalate approved complaints into official FIR and crime record entries.
- Create related FIR and crime records within a single transactional operation.

**Audit Management**
- Review administrative activities.
- Monitor login events.
- Track record creation and modification.
- Review access-denied events.
- Inspect sensitive operation history.

### 👤 3. Citizen Module

Citizens can access their own complaint management functionality.

- Self-registration.
- Secure login.
- Citizen dashboard.
- Submit new crime-related complaints.
- Provide incident details.
- Enter incident location and date.
- View submitted complaints.
- Track complaint status.
- View administrative remarks.
- Access only their own complaint records.

**Security:** Complaint ownership is validated using the authenticated user's database ID to prevent unauthorized access to another citizen's complaints.

### 🔎 4. Dynamic Crime & FIR Search

The application provides dynamic search functionality using Hibernate Criteria API and Spring Data JPA Specifications.

**Search Filters:**
- Case ID.
- FIR number.
- Suspect details.
- Incident date range.
- Crime category.
- Crime severity.
- Investigation status.
- Record type.
- General keyword search.

**Implementation:**
- `CrimeRecordSpecifications`
- `FirRecordSpecifications`
- `JpaSpecificationExecutor`
- Hibernate Criteria API
- Parameterized dynamic database queries.

### 📋 5. Audit Logging

The system maintains an audit trail for sensitive operations.

Examples of tracked events:

- LOGIN_SUCCESS
- ACCESS_DENIED
- CREATE_CRIME
- UPDATE_CRIME
- DELETE_CRIME
- ISSUE_FIR
- COMPLAINT_SUBMITTED
- COMPLAINT_APPROVED
- COMPLAINT_REJECTED

Audit records contain actor information, role, action, entity reference, details, and timestamp.

---

## 🖥️ Application Screenshots

The following section showcases the application's user interface and major workflows.

Store your seven screenshots inside:

`docs/screenshots/`

### 1. Login Page

Secure authentication interface for administrators and citizens.

![CRMS Login Page](docs/screenshots/01-login.png)

### 2. Administrator Dashboard

Centralized administrative dashboard for monitoring crime records, FIRs, and citizen complaints.

![CRMS Admin Dashboard](docs/screenshots/02-admin-dashboard.png)

### 3. Crime Records Management

Administrative interface for creating, viewing, updating, and managing crime records.

![Crime Records Management](docs/screenshots/03-crime-records.png)

### 4. FIR Management

Interface for managing First Information Reports and their associated crime records.

![FIR Management](docs/screenshots/04-fir-management.png)

### 5. Citizen Dashboard

Citizen portal for accessing submitted complaints and monitoring their progress.

![Citizen Dashboard](docs/screenshots/05-citizen-dashboard.png)

### 6. Complaint Management

Complaint submission and administrative review workflow.

![Complaint Management](docs/screenshots/06-complaint-management.png)

### 7. Audit Logs & Activity Monitoring

Administrative audit interface for monitoring sensitive operations and application activity.

![Audit Logs](docs/screenshots/07-audit-logs.png)

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Programming Language | Java 21 |
| Backend Framework | Spring Boot 3.3.5 |
| Security | Spring Security 6 |
| Authentication | CustomUserDetailsService, DaoAuthenticationProvider |
| Password Hashing | BCryptPasswordEncoder |
| ORM | Hibernate ORM |
| Persistence | Spring Data JPA |
| Dynamic Search | Hibernate Criteria API, JPA Specifications |
| Database | MySQL 8 |
| Frontend | HTML5, CSS3, Thymeleaf |
| Build Tool | Maven |
| Architecture | Layered Spring Boot MVC |
| Database Engine | InnoDB |
| Version Control | Git & GitHub |

---

## 🏗️ Application Architecture

The application follows a layered Spring Boot MVC architecture.

```text
                  BROWSER
                     |
                     |
          Thymeleaf HTML + CSS
                     |
                     ▼
           SPRING SECURITY 6
                     |
          Authentication & RBAC
                     |
          ┌──────────┴──────────┐
          |                     |
      ROLE_ADMIN             ROLE_USER
          |                     |
          ▼                     ▼
   ADMIN MODULE           CITIZEN MODULE
          |                     |
          └──────────┬──────────┘
                     |
                     ▼
              MVC CONTROLLERS
                     |
       ┌─────────────┼──────────────┐
       |             |              |
   AuthController AdminController CitizenController
                     |
               SearchController
                     |
                     ▼
                SERVICE LAYER
                     |
       ┌─────────────┼──────────────┐
       |             |              |
   UserService  CrimeRecordService  FirRecordService
       |             |              |
       |       ComplaintService     |
       |             |              |
       └─────────────┼──────────────┘
                     |
                     ▼
           REPOSITORY LAYER
                     |
             Spring Data JPA
                     |
              Hibernate ORM
                     |
                     ▼
                MYSQL 8
                     |
       ┌─────────────┼──────────────┐
       |             |              |
     users      crime_records    fir_records
       |                            |
       |          complaints        |
       |                            |
       └──────────── audit_logs ────┘
```

### Application Layers

**1. Presentation Layer**
- Thymeleaf templates.
- HTML and CSS interfaces.
- Forms and dashboard views.
- CSRF token integration.

**2. Security Layer**
- Spring Security filter chain.
- DaoAuthenticationProvider.
- CustomUserDetailsService.
- CustomAccessDeniedHandler.
- Role-based route protection.
- Method-level authorization.

**3. Controller Layer**

| Controller | Responsibility |
|---|---|
| AuthController | Login, registration, and access-denied pages |
| AdminController | Crime records, FIRs, complaints, and audit logs |
| CitizenController | Citizen dashboard and complaint operations |
| SearchController | Dynamic crime and FIR search |

**4. Service Layer**

| Service | Responsibility |
|---|---|
| UserService | User registration and management |
| CrimeRecordService | Crime record business operations |
| FirRecordService | FIR business operations |
| ComplaintService | Citizen complaint processing and escalation |
| AuditLogService | Security and activity audit logging |

**5. Repository Layer**
- Spring Data JPA repositories.
- JpaRepository interfaces.
- JpaSpecificationExecutor.
- CrimeRecordSpecifications.
- FirRecordSpecifications.

**6. Database Layer**
- MySQL 8.
- Hibernate ORM.
- Relational entity mapping.
- Transaction management.
- Database constraints and relationships.

---

## 🗄️ Database Design

The application uses MySQL 8 with five primary entities.

### 1. Users

**Table:** `users`

Stores administrator and citizen account information.

| Column | Data Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| full_name | VARCHAR(120) | User's full name |
| email | VARCHAR(160) | Unique email |
| password_hash | VARCHAR(100) | BCrypt password hash |
| role | VARCHAR(20) | ROLE_ADMIN / ROLE_USER |
| badge_number | VARCHAR(40) | Optional officer badge |
| phone | VARCHAR(30) | Contact number |
| enabled | BOOLEAN | Account status |
| created_at | TIMESTAMP | Account creation date |

### 2. Crime Records

**Table:** `crime_records`

Stores official crime record information.

| Column | Data Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| case_id | VARCHAR(40) | Unique case identifier |
| title | VARCHAR(180) | Crime title |
| category | VARCHAR(80) | Crime category |
| severity | VARCHAR(20) | LOW / MEDIUM / HIGH / CRITICAL |
| status | VARCHAR(30) | Investigation status |
| location | VARCHAR(200) | Incident location |
| incident_date | DATE | Date of incident |
| description | TEXT | Crime description |
| penal_section | VARCHAR(80) | Applicable penal section |
| suspect_info | VARCHAR(255) | Suspect information |
| assigned_officer | VARCHAR(120) | Assigned officer |
| created_by_id | BIGINT | Reference to users |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 3. FIR Records

**Table:** `fir_records`

Stores First Information Report information.

| Column | Data Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| fir_number | VARCHAR(40) | Unique FIR number |
| crime_record_id | BIGINT | Unique crime record reference |
| police_station | VARCHAR(140) | Police station |
| filed_by_name | VARCHAR(120) | Complainant name |
| officer_in_charge | VARCHAR(120) | Responsible officer |
| filed_date | DATE | FIR filing date |
| summary | TEXT | FIR summary |
| status | VARCHAR(30) | FIR status |
| created_at | TIMESTAMP | Creation timestamp |

### 4. Complaints

**Table:** `complaints`

Stores complaints submitted by citizens.

| Column | Data Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| complaint_id | VARCHAR(40) | Unique complaint identifier |
| submitted_by_id | BIGINT | Citizen reference |
| title | VARCHAR(180) | Complaint title |
| category | VARCHAR(80) | Complaint category |
| location | VARCHAR(200) | Incident location |
| incident_date | DATE | Incident date |
| description | TEXT | Complaint description |
| contact_phone | VARCHAR(30) | Contact number |
| status | VARCHAR(30) | Complaint status |
| admin_remarks | TEXT | Administrator remarks |
| linked_fir_id | BIGINT | Optional FIR reference |
| created_at | TIMESTAMP | Creation timestamp |
| updated_at | TIMESTAMP | Last update timestamp |

### 5. Audit Logs

**Table:** `audit_logs`

Stores application security and administrative activity.

| Column | Data Type | Description |
|---|---|---|
| id | BIGINT | Primary key |
| actor_email | VARCHAR(160) | User performing the action |
| actor_role | VARCHAR(30) | User role |
| action | VARCHAR(60) | Performed action |
| entity_type | VARCHAR(40) | Entity category |
| entity_ref | VARCHAR(60) | Entity reference |
| details | VARCHAR(500) | Additional information |
| created_at | TIMESTAMP | Event timestamp |

---

## 🔗 Entity Relationships

```text
             USERS
               |
       ┌───────┴────────┐
       |                |
       ▼                ▼
  CRIME_RECORDS      COMPLAINTS
       |                |
       ▼                |
   FIR_RECORDS ◄────────┘
       |
       |
    AUDIT_LOGS
```

**Relationships:**

- One user can create multiple crime records.
- One crime record can have one associated FIR.
- One citizen can submit multiple complaints.
- Multiple complaints can reference an FIR after escalation.
- Audit logs independently maintain records of application activities.

**Important database constraints:**
- Unique email addresses.
- Unique crime case IDs.
- Unique FIR numbers.
- Unique complaint IDs.
- One-to-one relationship between crime records and FIR records.
- Foreign key constraints for related entities.

---

## 🔐 Security Implementation

Security is an important part of the CRMS application.

| Security Feature | Implementation |
|---|---|
| Authentication | Spring Security 6 |
| Password Hashing | BCryptPasswordEncoder(12) |
| User Loading | CustomUserDetailsService |
| Authorization | Role-Based Access Control |
| Method Security | @PreAuthorize |
| CSRF Protection | Spring Security CSRF |
| Session Protection | Session Fixation Migration |
| Session Restriction | Single Active Session |
| Ownership Validation | Authenticated User ID |
| Access Denial | CustomAccessDeniedHandler |
| Audit Trail | AuditLogService |
| Database Access | Spring Data JPA and Hibernate |

### Important Security Practices

- Passwords are stored as BCrypt hashes rather than plaintext.
- Administrator and citizen routes are protected separately.
- Citizen complaint access is restricted through ownership validation.
- Sensitive operations use method-level authorization.
- Dynamic search filters use parameterized query construction.
- Complaint escalation uses transactional business operations.
- Sensitive activities are recorded in audit logs.

---

## 🔄 Complaint-to-FIR Workflow

One of the important business workflows in CRMS is converting an approved citizen complaint into an official FIR and crime record.

```text
Citizen Registration
        |
        ▼
Citizen Login
        |
        ▼
Submit Complaint
        |
        ▼
Complaint Status: SUBMITTED
        |
        ▼
Administrator Reviews Complaint
        |
        ▼
     Decision
        |
   ┌────┴─────┐
   |          |
Approve     Reject
   |          |
   ▼          ▼
Create      REJECTED
Crime Record
   |
   ▼
Create FIR
   |
   ▼
Link Complaint to FIR
   |
   ▼
CONVERTED_TO_FIR
```

The complaint escalation operation uses a single Hibernate `@Transactional` operation so the creation of the crime record, FIR, and complaint linkage can be handled together.

---

## 🔍 Dynamic Search Implementation

CRMS uses Spring Data JPA Specifications and Hibernate Criteria API to construct dynamic database queries.

**Specification Classes:**

- `CrimeRecordSpecifications`
- `FirRecordSpecifications`

**Supported search criteria:**

- Case ID.
- FIR number.
- Suspect details.
- Date range.
- Crime status.
- Crime category.
- Record type.
- General keywords.

This approach allows multiple optional search filters to be combined without creating separate repository methods for every possible filter combination.

---

## 📂 Project Structure

```text
crime-records-management-system/
│
├── spring-boot-project/
│   │
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/
│   │   │   │       └── crms/
│   │   │   │           ├── config/
│   │   │   │           ├── controller/
│   │   │   │           ├── entity/
│   │   │   │           ├── repository/
│   │   │   │           ├── security/
│   │   │   │           ├── service/
│   │   │   │           ├── specification/
│   │   │   │           └── CrmsApplication.java
│   │   │   │
│   │   │   └── resources/
│   │   │       ├── static/
│   │   │       │   ├── css/
│   │   │       │   ├── js/
│   │   │       │   └── images/
│   │   │       │
│   │   │       ├── templates/
│   │   │       └── application.properties
│   │   │
│   │   └── test/
│   │
│   └── pom.xml
│
├── docs/
│   └── screenshots/
│       ├── 01-login.png
│       ├── 02-admin-dashboard.png
│       ├── 03-crime-records.png
│       ├── 04-fir-management.png
│       ├── 05-citizen-dashboard.png
│       ├── 06-complaint-management.png
│       └── 07-audit-logs.png
│
└── README.md
```

*The package and directory names above describe the intended organization; adjust them to match the actual source code if they differ.*

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure the following tools are installed:

- JDK 21
- MySQL 8
- Apache Maven
- Git
- Eclipse IDE or IntelliJ IDEA

### Step 1: Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

### Step 2: Navigate to the Project

```bash
cd vibe-coding
cd crime-records-management-system
cd spring-boot-project
```

### Step 3: Create MySQL Database

Open MySQL and execute:

```sql
CREATE DATABASE crms_db;
```

### Step 4: Configure Database Connection

Update your `application.properties` file.

```properties
spring.application.name=crime-records-management-system

spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/crms_db}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:}

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true
```

Configure your actual database credentials using environment variables or a local configuration file.

Do not commit database passwords or other secrets to GitHub.

### Step 5: Build the Application

```bash
mvn clean install
```

### Step 6: Run the Application

```bash
mvn spring-boot:run
```

### Step 7: Open in Browser

```text
http://localhost:8080
```

The application can now be accessed through the browser.

*Note: The exact application URL, database configuration, and initial administrator account depend on the implemented source code.*

---

## 🧪 Testing & Validation

Important application workflows to test:

- Administrator login.
- Citizen registration.
- Citizen login.
- Crime record creation.
- Crime record updating and deletion.
- FIR creation.
- Complaint submission.
- Complaint review and approval.
- Complaint rejection.
- Complaint-to-FIR escalation.
- Dynamic crime record search.
- Dynamic FIR search.
- Citizen complaint ownership validation.
- Unauthorized route access.
- Audit log generation.
- Session management.

---

## 🎓 Key Learning Outcomes

Through this project, I explore and practice:

- Java 21 application development.
- Spring Boot MVC architecture.
- Spring Security authentication and authorization.
- Custom UserDetailsService implementation.
- BCrypt password hashing.
- Hibernate ORM and JPA entity relationships.
- Spring Data JPA repository development.
- Hibernate Criteria API.
- Dynamic query construction using Specifications.
- Transaction management using `@Transactional`.
- Method-level security using `@PreAuthorize`.
- Secure session management.
- CSRF protection.
- Database relationship management.
- Ownership validation and IDOR prevention.
- Audit logging and activity monitoring.
- Building role-based web applications.
- Developing maintainable layered architectures.

---

## 🚀 Future Enhancements

Potential improvements for future versions:

- Advanced analytics dashboard.
- PDF report generation for FIRs and crime records.
- Secure document and evidence uploads.
- Email notifications for complaint status updates.
- Advanced investigation tracking.
- Officer assignment management.
- Pagination and advanced sorting.
- Automated integration and unit testing.
- Dashboard charts and crime statistics.
- Enhanced administrative reporting.

---

## ⚠️ Project Disclaimer

This project is developed for educational and portfolio demonstration purposes.

It is not an official law enforcement system and is not intended to store real citizen complaints, criminal records, personally identifiable information, or confidential investigation data.

The application should undergo appropriate security, privacy, legal, and operational reviews before any real-world deployment.

---

## 👩‍💻 Developer

**Ankita Kumari**

Aspiring Java Full Stack Developer | AI-Assisted Development Enthusiast

- GitHub: [@ankitakr9](https://github.com/ankitakr9)
- Main Repository: [Vibe Coding](https://github.com/ankitakr9/vibe-coding)

---

## 🤖 AI-Assisted Development

This project is part of my **Vibe Coding – AI-Assisted Development Portfolio**.

I use Google AI Studio (Gemini) to explore application ideas, accelerate development, and experiment with modern software engineering concepts.

My development workflow includes:

1. Requirement analysis.
2. Prompt engineering.
3. AI-assisted code generation.
4. Code review and understanding.
5. Feature customization.
6. Debugging and testing.
7. Documentation.
8. Git and GitHub version control.

AI assists the development process, while understanding, reviewing, and improving the implementation remain important parts of my learning journey.

---

### 🚀 Building Better Software, One Project at a Time!