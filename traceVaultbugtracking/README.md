# 🐞 TraceVault – Bug Tracking & Project Management System

### Track. Prioritize. Assign. Resolve.

**TraceVault** is a web-based Bug Tracking and Project Management System designed to help software development teams manage defects throughout the software development lifecycle.

The application provides a centralized platform where reporters can submit bugs, developers can investigate and resolve issues, and administrators can manage projects, team members, assignments, and application activities.

Built around a layered MVC architecture, TraceVault explores real-world software engineering concepts such as role-based access control, transactional business operations, relational database design, audit logging, issue lifecycle management, and dynamic search.

---

## 🎯 Project Objectives

- Build a centralized bug and issue tracking platform.
- Manage software defects throughout their lifecycle.
- Enable reporters to submit bugs with detailed reproduction steps.
- Allow developers to investigate, update, and resolve assigned issues.
- Provide administrators with project and team management capabilities.
- Implement role-based access control using Spring Security.
- Maintain a detailed history of bug updates and assignments.
- Support multi-criteria search and filtering.
- Prevent accidental deletion of projects containing existing bugs.
- Maintain data integrity using MySQL foreign key constraints.
- Understand transactional operations using Spring Data JPA and Hibernate.
- Explore secure authentication and application authorization.

---

## ✨ Core Features

### 1. 🐛 Defect Logging & Lifecycle Tracking

- Create bug reports with unique bug keys.
- Associate bugs with software projects.
- Record issue title and detailed description.
- Add reproduction steps for easier investigation.
- Capture environment information.
- Assign severity/priority levels:
  - LOW
  - MEDIUM
  - HIGH
  - CRITICAL
- Track the complete bug lifecycle:

```text
OPEN
  ↓
IN_PROGRESS
  ↓
IN_REVIEW
  ↓
RESOLVED
  ↓
CLOSED
```

### 2. 👨‍💻 Developer Assignment

- Assign bugs to active developers.
- Reassign bugs when responsibilities change.
- Track the currently assigned engineer.
- Maintain assignment history.
- Record assignment changes in the audit trail.
- Allow administrators and developers to manage assignments.

### 3. 🔎 Search & Multi-Criteria Filtering

Search bugs using:

- Bug Key (Example: CORE-101)
- Numeric Bug ID
- Bug Title
- Bug Description

Combine search with filters for:

- Bug Status
- Priority
- Project
- Assigned Developer

This makes it easier to locate specific defects in large project collections.

### 4. 🏢 Project & Team Management

Administrator capabilities include:

- Create new projects.
- Edit project information.
- Archive existing projects.
- Restore archived projects.
- Delete empty projects safely.
- Assign project leads.
- Provision team accounts.
- Change user roles.
- Deactivate user accounts.

**Data integrity:** Projects containing existing bugs cannot be deleted because the database enforces `ON DELETE RESTRICT`.

### 5. 💬 Collaboration & Comments

- Add comments to bug reports.
- Maintain discussion threads for individual issues.
- Record investigation updates.
- Allow team members to collaborate on defect resolution.
- Maintain comment author and creation timestamps.

### 6. 📜 Audit Trail & Change History

TraceVault maintains a history of important bug changes.

Audit information includes:

- Bug reference.
- User who performed the action.
- Updated field.
- Previous value.
- New value.
- Timestamp.

Examples of tracked changes:

- Bug status updates.
- Priority changes.
- Developer assignments.
- Reassignments.
- Other recorded issue modifications.

This helps teams understand how an issue evolved throughout its lifecycle.

### 7. 📊 Dashboard & Workflow Board

The dashboard provides an overview of project activity.

Features include:

- Total bug count.
- Bug status distribution.
- Priority breakdown.
- Recent audit activity.
- Priority issue queue.
- Project overview.
- Five-column bug workflow board.

---

## 👥 Role-Based Access Control (RBAC)

TraceVault supports three application roles:

- `ROLE_ADMIN`
- `ROLE_DEVELOPER`
- `ROLE_REPORTER`

### Permission Matrix

| Capability | Admin | Developer | Reporter |
|---|:---:|:---:|:---:|
| View Dashboard | ✅ | ✅ | ✅ |
| View Issues | ✅ | ✅ | ✅ |
| View Projects | ✅ | ✅ | ✅ |
| Create Bug Reports | ✅ | ✅ | ✅ |
| Post Comments | ✅ | ✅ | ✅ |
| Update Bug Status | ✅ | ✅ | ❌ |
| Assign Developers | ✅ | ✅ | ❌ |
| Delete Bugs | ✅ | ❌ | ❌ |
| Create Projects | ✅ | ❌ | ❌ |
| Edit Projects | ✅ | ❌ | ❌ |
| Archive / Restore Projects | ✅ | ❌ | ❌ |
| Delete Empty Projects | ✅ | ❌ | ❌ |
| Provision Team Accounts | ✅ | ❌ | ❌ |
| Change User Roles | ✅ | ❌ | ❌ |
| Deactivate Accounts | ✅ | ❌ | ❌ |

Access permissions are enforced through Spring Security rather than relying only on frontend visibility.

---

## 🏗️ System Architecture

TraceVault follows a **Layered MVC Architecture**.

```text
┌───────────────────────────────────────────────────────────────┐
│                  PRESENTATION LAYER                           │
│                         Thymeleaf                             │
│                                                               │
│  login.html | dashboard.html | bugs/list.html                 │
│  bugs/detail.html | bugs/form.html | admin/projects.html      │
└───────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                    SECURITY LAYER                              │
│                     Spring Security 6                          │
│                                                               │
│  SecurityFilterChain                                          │
│  BCryptPasswordEncoder (Strength 12)                           │
│  CustomUserDetailsService                                     │
│  Role-Based Authorization                                     │
│  CSRF Protection                                              │
└───────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                   CONTROLLER LAYER                             │
│                       Spring MVC                               │
│                                                               │
│  AuthController                                               │
│  BugController                                                │
│  AdminProjectController                                       │
└───────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                     SERVICE LAYER                              │
│                                                               │
│  BugService                                                  │
│  ProjectService                                               │
│                                                               │
│  Business Logic | Validation | Assignment                     │
│  Status Updates | Audit Logging | Transactions                │
└───────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                 DATA ACCESS LAYER                              │
│                   Spring Data JPA                              │
│                       Hibernate                                │
│                                                               │
│  BugRepository                                                │
│  ProjectRepository                                            │
│  UserRepository                                               │
│                                                               │
│  JPQL | JOIN FETCH | Parameterized Queries                    │
└───────────────────────────────┬───────────────────────────────┘
                                │
                                ▼
┌───────────────────────────────────────────────────────────────┐
│                    DATABASE LAYER                              │
│                         MySQL 8                                │
│                                                               │
│  users | projects | bugs                                      │
│  bug_comments | bug_history                                   │
└───────────────────────────────────────────────────────────────┘
```

### Architecture Components

| Layer | Responsibility |
|---|---|
| Presentation | Displays application pages using Thymeleaf. |
| Security | Handles authentication, authorization, and CSRF protection. |
| Controller | Processes HTTP requests and returns application views. |
| Service | Implements business rules and transactional operations. |
| Repository | Performs database operations using Spring Data JPA. |
| Database | Stores users, projects, bugs, comments, and history. |

---

## 🗄️ Database Design – MySQL 8

TraceVault uses a relational database consisting of five main tables.

### 1. Users

Stores application users and their roles.

| Column | Description |
|---|---|
| id | Primary key |
| full_name | User's full name |
| email | Unique email address |
| password_hash | Encoded password |
| role | ADMIN, DEVELOPER, or REPORTER |
| job_title | Professional designation |
| active | Account activation status |
| created_at | Account creation timestamp |

### 2. Projects

Stores software project information.

| Column | Description |
|---|---|
| id | Primary key |
| code | Unique project code |
| name | Project name |
| description | Project description |
| lead_id | Project lead reference |
| status | ACTIVE or archived status |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### 3. Bugs

Stores bug reports and their lifecycle information.

| Column | Description |
|---|---|
| id | Primary key |
| bug_key | Unique bug identifier |
| title | Bug title |
| description | Detailed description |
| steps_to_reproduce | Reproduction instructions |
| environment | Environment information |
| status | Current bug status |
| priority | Bug priority |
| project_id | Associated project |
| reporter_id | User who reported the bug |
| assignee_id | Assigned developer |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### 4. Bug Comments

Stores comments associated with individual bug reports.

| Column | Description |
|---|---|
| id | Primary key |
| bug_id | Associated bug |
| author_id | Comment author |
| body | Comment content |
| created_at | Comment timestamp |

### 5. Bug History

Stores recorded changes made to bug reports.

| Column | Description |
|---|---|
| id | Primary key |
| bug_id | Associated bug |
| actor_name | User who performed the action |
| field_name | Updated field |
| old_value | Previous value |
| new_value | Updated value |
| created_at | Change timestamp |

### Entity Relationships

```text
USERS
  │
  ├──────────────< PROJECTS
  │                  │
  │                  └──────────────< BUGS
  │
  ├──────────────< BUGS (Reporter)
  │
  ├──────────────< BUGS (Assignee)
  │
  └──────────────< BUG_COMMENTS

BUGS
  │
  ├──────────────< BUG_COMMENTS
  │
  └──────────────< BUG_HISTORY
```

### Database Integrity & Optimization

- Unique constraints on user email, project code, and bug key.
- Indexes on bug status, priority, and project ID.
- Foreign key constraints maintain relational integrity.
- `ON DELETE RESTRICT` protects project and reporter references.
- `ON DELETE SET NULL` handles optional project leads and developer assignments.
- `ON DELETE CASCADE` removes associated comments and history when a bug is explicitly deleted.
- InnoDB provides transactional database support.

---

## 🔐 Security Implementation

TraceVault incorporates several application security mechanisms.

| Security Feature | Implementation |
|---|---|
| Authentication | Spring Security 6 |
| Password Hashing | BCryptPasswordEncoder |
| Password Strength | BCrypt strength 12 |
| Authorization | Role-Based Access Control |
| CSRF Protection | Spring Security CSRF |
| Session Security | Spring Security session management |
| User Management | Active account validation |
| Database Access | Spring Data JPA / Hibernate |
| Query Handling | Parameterized JPQL queries |
| Data Integrity | MySQL foreign key constraints |
| Auditability | Bug change history |

---

## 🔄 Important Application Workflows

### Bug Creation Workflow

```text
User Login
    |
    ▼
Open Bug Reporting Form
    |
    ▼
Select Project
    |
    ▼
Enter Bug Details
    |
    ▼
Set Priority and Environment
    |
    ▼
Submit Bug Report
    |
    ▼
Generate Unique Bug Key
    |
    ▼
Save Bug in MySQL
    |
    ▼
Create Initial History Entry
```

### Bug Assignment Workflow

```text
Admin / Developer
       |
       ▼
Select Bug
       |
       ▼
Choose Active Developer
       |
       ▼
Assign / Reassign Bug
       |
       ▼
Update Assignee
       |
       ▼
Record Change in Audit History
```

### Bug Resolution Workflow

```text
OPEN
  |
  ▼
IN_PROGRESS
  |
  ▼
IN_REVIEW
  |
  ▼
RESOLVED
  |
  ▼
CLOSED
```

---

## 🌐 Key Application Routes

| Module | Endpoint | Purpose | Access |
|---|---|---|---|
| Authentication | `POST /login` | User authentication | Public |
| Authentication | `POST /api/auth/login` | API login | Public |
| Registration | `POST /api/auth/register` | Register reporter | Public |
| Dashboard | `GET /api/dashboard` | Dashboard metrics | Authenticated |
| Bugs | `GET /api/bugs` | Search and filter bugs | Authenticated |
| Bugs | `POST /api/bugs` | Create bug | Authenticated |
| Bugs | `PATCH /api/bugs/:id` | Update bug information | Developer/Admin for status and assignment |
| Bugs | `DELETE /api/bugs/:id` | Delete bug | Admin |
| Comments | `POST /api/bugs/:id/comments` | Add comment | Authenticated |
| Projects | `GET /api/projects` | View projects | Authenticated |
| Projects | `POST /api/projects` | Create project | Admin |
| Projects | `PATCH /api/projects` | Update project | Admin |
| Projects | `DELETE /api/projects` | Delete empty project | Admin |
| Users | `GET /api/users` | View team accounts | According to authorization |
| Users | `POST /api/users` | Provision account | Admin |
| Users | `PATCH /api/users` | Manage users and roles | Admin |

---

## 🛠️ Technology Stack

### Backend

- Java 17
- Spring Boot 3.2
- Spring MVC
- Spring Security 6
- Spring Data JPA
- Hibernate ORM
- Maven

### Frontend

- Thymeleaf
- HTML5
- CSS3
- JavaScript
- Spring Security role-aware UI controls

### Database

- MySQL 8
- JDBC
- Hibernate ORM
- InnoDB Storage Engine

### Development Tools

- Eclipse IDE / IntelliJ IDEA
- Visual Studio Code
- Git
- GitHub
- MySQL Workbench
- Postman
- Maven

---

## 📸 Application Screenshots

The following five screenshots demonstrate the main application interfaces and workflows.

Place the images inside:

```text
docs/
└── screenshots/
    ├── 01-login.png
    ├── 02-dashboard.png
    ├── 03-bug-management.png
    ├── 04-bug-details-comments.png
    └── 05-project-team-management.png
```

### 1. Login & Authentication

Displays the TraceVault login interface.

![TraceVault Login](docs/screenshots/01-login.png)

### 2. Dashboard & Bug Overview

Displays dashboard metrics, bug status distribution, priority queue, and recent activity.

![TraceVault Dashboard](docs/screenshots/02-dashboard.png)

### 3. Bug Management & Workflow Board

Displays the bug listing, search filters, priorities, assignments, and issue statuses.

![TraceVault Bug Management](docs/screenshots/03-bug-management.png)

### 4. Bug Details & Collaboration

Displays detailed bug information, reproduction steps, comments, and change history.

![TraceVault Bug Details](docs/screenshots/04-bug-details-comments.png)

### 5. Project & Team Management

Displays administrator functionality for managing projects and team accounts.

![TraceVault Project Management](docs/screenshots/05-project-team-management.png)

---

## 🚀 Getting Started

### Prerequisites

Install the following software before running the application:

- JDK 17 or later
- Maven
- MySQL 8
- IDE such as Eclipse or IntelliJ IDEA
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

### Step 2: Navigate to TraceVault

```bash
cd vibe-coding/tracevault
```

If the Spring Boot application is inside a subfolder, navigate to that folder before running Maven.

### Step 3: Create MySQL Database

Open MySQL Workbench or your MySQL terminal.

```sql
CREATE DATABASE tracevault_db;
```

### Step 4: Configure Database Connection

Configure the following settings in `src/main/resources/application.properties`:

```properties
spring.application.name=tracevault

spring.datasource.url=${DB_URL:jdbc:mysql://localhost:3306/tracevault_db}
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD:}

spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.format_sql=true

spring.jpa.open-in-view=false
```

Update the environment variables or local configuration with your own MySQL credentials.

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

The application should open in your browser once the Spring Boot server starts successfully.

---

## 📚 Concepts Practiced

Through TraceVault, I explored the following software development concepts:

- Layered MVC Architecture
- Object-Oriented Programming
- Spring Boot Application Development
- Spring Security Authentication
- Role-Based Access Control
- Spring Data JPA
- Hibernate ORM
- Entity Relationships
- MySQL Database Design
- Foreign Key Constraints
- Database Indexing
- Transaction Management
- Service Layer Business Logic
- Repository Pattern
- JPQL Queries
- JOIN FETCH
- Search and Filtering
- Form Handling and Validation
- Bug Lifecycle Management
- User and Project Management
- Audit Logging
- Collaborative Application Design
- Git and GitHub Version Control

---

## ⚠️ Hosted Preview Note

The hosted interactive preview uses a Node.js-based implementation because the preview environment does not provide a JVM or MySQL server.

The preview uses:

- Express for backend request handling.
- React for the frontend.
- scrypt for password hashing.
- A persistent JSON file store at `.data/tracevault-db.json`.

It demonstrates the application's workflows, role-based access rules, and data model.

The Java Spring Boot implementation is the separate backend architecture using MySQL 8, Spring Security, Hibernate, and Spring Data JPA.

The hosted preview and Java implementation should not be treated as the same runtime or deployment.

---

## 🔮 Future Enhancements

Potential improvements for future versions:

- Email notifications for bug assignments.
- File and screenshot attachments for bug reports.
- Advanced project-level analytics.
- Bug resolution time reports.
- Developer workload monitoring.
- Exportable bug reports in PDF and CSV formats.
- Integration with GitHub Issues.
- REST API documentation using Swagger/OpenAPI.
- Automated unit and integration testing.
- Docker-based deployment.
- CI/CD pipeline integration.

---

## 👩‍💻 About the Developer

**Ankita Kumari**

Aspiring Java Full Stack Developer | AI-Assisted Development Enthusiast

- GitHub: [@ankitakr9](https://github.com/ankitakr9)
- Main Portfolio: [Vibe Coding](https://github.com/ankitakr9/vibe-coding)

---

### 🚀 TraceVault – Bringing Clarity to Software Defect Management.

*Built as part of my Vibe Coding journey to explore real-world software development concepts through practical applications.*