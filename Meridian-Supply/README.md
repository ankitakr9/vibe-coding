# 📦 Meridian Supply | Supply Chain Management System

### Manage Inventory. Streamline Procurement. Track Deliveries.

Meridian Supply is a full-stack Java web application designed to simplify supply chain operations, inventory management, procurement orders, shipment fulfillment, and received-goods quality inspections.

The application provides separate Admin and Buyer modules with role-based access control, secure authentication, inventory tracking, transactional order processing, and feedback management.

Built using Java, Spring Boot, Spring Security, Hibernate ORM, Thymeleaf, and MySQL.

---

## 📸 Application Screenshots

### 1. Login Page

Secure authentication for administrators and buyers.

![Login Page](docs/screenshots/login.png)

### 2. Admin Dashboard

Provides an overview of inventory, low-stock alerts, pending approvals, and customer feedback.

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### 3. Inventory Management

Allows administrators to add, update, manage, and restock products.

![Inventory Management](docs/screenshots/inventory-management.png)

### 4. Buyer Catalog

Buyers can explore available products, search inventory, filter categories, and place procurement orders.

![Buyer Catalog](docs/screenshots/buyer-catalog.png)

### 5. Order Management

Administrators can manage order fulfillment while buyers can track their orders and delivery status.

![Order Management](docs/screenshots/order-management.png)

---

## 🚀 Key Features

### 👨‍💼 Admin Module

- Operations dashboard with inventory statistics.
- Low-stock alerts and pending order approvals.
- Complete product inventory CRUD operations.
- Quick product restocking.
- Order approval and shipment fulfillment.
- Order status management.
- Quality feedback review and resolution.
- Role-based access restricted to administrators.

### 🛒 Buyer Module

- Secure buyer registration and login.
- Browse and search available products.
- Filter products by category.
- View real-time inventory availability.
- Place procurement orders.
- Track order status and carrier tracking numbers.
- Cancel pending orders.
- Submit quality feedback after successful delivery.

### 🔐 Security Features

- Spring Security 6 authentication and authorization.
- Role-Based Access Control (RBAC).
- BCrypt password encryption.
- Session-based authentication.
- CSRF protection.
- Protected admin and buyer routes.
- Server-side form validation.
- Buyer ownership verification for orders and feedback.

### ⚙️ Inventory & Order Management

- Transactional stock reservation.
- Pessimistic database locking to prevent overselling.
- Automatic stock restoration when eligible orders are cancelled.
- Order lifecycle management:

```text
PENDING
   |
   v
APPROVED
   |
   v
SHIPPED
   |
   v
DELIVERED
```

Orders can also be cancelled according to the application's business rules.

---

## 🛠️ Technology Stack

| Category             | Technologies            |
| -------------------- | ----------------------- |
| Programming Language | Java 17                 |
| Backend Framework    | Spring Boot 3.4         |
| Web Framework        | Spring MVC              |
| Security             | Spring Security 6       |
| ORM Framework        | Hibernate ORM           |
| Persistence          | Spring Data JPA         |
| Frontend             | Thymeleaf, HTML, CSS    |
| Database             | MySQL 8                 |
| Password Hashing     | BCrypt                  |
| Build Tool           | Maven                   |
| Validation           | Jakarta Bean Validation |

---

## 🏗️ Application Architecture

The application follows a layered Spring Boot MVC architecture.

```text
             User / Browser
                    |
                    v
             Spring Security
                    |
                    v
             Controller Layer
        (Auth / Admin / Buyer)
                    |
                    v
               Service Layer
       (Business Logic & Validation)
                    |
                    v
             Repository Layer
             (Spring Data JPA)
                    |
                    v
              Hibernate ORM
                    |
                    v
              MySQL Database
```

### Project Layers

| Layer              | Responsibility                                    |
| ------------------ | ------------------------------------------------- |
| Security Layer     | Authentication, authorization, and access control |
| Presentation Layer | Thymeleaf templates and application UI            |
| Controller Layer   | HTTP requests, validation, and navigation         |
| Service Layer      | Business logic and transaction management         |
| Repository Layer   | Database operations using Spring Data JPA         |
| Database Layer     | Persistent storage using MySQL                    |

---

## 🗄️ Database Schema

The application uses a MySQL database named `meridian_supply` with four primary tables.

| Table           | Description                                              |
| --------------- | -------------------------------------------------------- |
| `users`         | Stores administrator and buyer account information       |
| `products`      | Stores inventory, SKU, pricing, and stock information    |
| `supply_orders` | Stores procurement orders and shipment details           |
| `feedback`      | Stores received-goods inspection reports and resolutions |

### Entity Relationships

- User → SupplyOrder: One user can place multiple orders.
- Product → SupplyOrder: One product can be associated with multiple orders.
- SupplyOrder → Feedback: One order can have at most one feedback record.
- User → Feedback: One user can submit multiple feedback records.

### Hibernate Relationships

- `@ManyToOne` – SupplyOrder to User.
- `@ManyToOne` – SupplyOrder to Product.
- `@OneToOne` – SupplyOrder to Feedback.
- `@ManyToOne` – Feedback to User.

---

## 🔄 Important Technical Implementations

### 1. Transaction Management

Uses `@Transactional` to maintain database consistency during order placement, cancellation, and inventory updates.

### 2. Concurrency Control

Uses `@Lock(LockModeType.PESSIMISTIC_WRITE)` to lock product records during stock-sensitive operations and prevent concurrent orders from overselling inventory.

### 3. Optimized Database Fetching

Uses `@EntityGraph` to retrieve related entities efficiently and avoid common N+1 query problems.

### 4. Password Security

Uses `BCryptPasswordEncoder` to securely hash user passwords.

### 5. Validation and Ownership Checks

Uses Jakarta Bean Validation and service-level ownership checks to ensure that buyers can only manage their own eligible orders and feedback.

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Java JDK 17 or later
- Maven 3.9+
- MySQL 8
- IDE (Eclipse / IntelliJ IDEA / VS Code)

### Step 1: Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

Navigate to the project:

```bash
cd vibe-coding/Meridian-Supply/spring-boot-app
```

### Step 2: Create MySQL Database

Open MySQL Workbench and execute:

```sql
CREATE DATABASE meridian_supply;
```

### Step 3: Configure Database Credentials

Open:

`src/main/resources/application.properties`

Update your MySQL username and password:

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/meridian_supply?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC

spring.datasource.username=root
spring.datasource.password=YOUR_MYSQL_PASSWORD
```

### Step 4: Build the Application

```bash
mvn clean install
```

### Step 5: Run the Application

```bash
mvn spring-boot:run
```

### Step 6: Access the Application

Open your browser:

```text
http://localhost:8080
```

---

## 🔑 Development Login Credentials

The application initializes sample administrator and buyer accounts when the users table is empty.

| Role  | Email                | Password    |
| ----- | -------------------- | ----------- |
| Admin | admin@meridian.local | Admin@12345 |
| Buyer | buyer@meridian.local | Buyer@12345 |

**Note:** These are development credentials. Change them before deploying the application publicly.

---

## 📁 Project Structure

```text
spring-boot-app/
│
├── src/
│   └── main/
│       ├── java/
│       │   └── .../
│       │       ├── config/
│       │       ├── controller/
│       │       ├── model/
│       │       ├── repository/
│       │       ├── service/
│       │       └── ...
│       │
│       └── resources/
│           ├── static/
│           │   └── css/
│           ├── templates/
│           │   ├── auth/
│           │   ├── admin/
│           │   ├── buyer/
│           │   └── fragments/
│           ├── application.properties
│           └── schema.sql
│
├── docs/
│   └── screenshots/
│       ├── login.png
│       ├── admin-dashboard.png
│       ├── inventory-management.png
│       ├── buyer-catalog.png
│       └── order-management.png
│
├── pom.xml
└── README.md
```

---

## 🎯 Learning Outcomes

Through this project, I explored and practiced:

- Java-based web application development.
- Spring Boot MVC architecture.
- Spring Security authentication and authorization.
- Hibernate ORM and JPA entity relationships.
- Spring Data JPA repositories.
- MySQL database design and integration.
- Transaction management using `@Transactional`.
- Database concurrency using pessimistic locking.
- Optimized fetching using `@EntityGraph`.
- Server-side rendering using Thymeleaf.
- Form validation and exception handling.

---

## 👩‍💻 Developer

**Ankita Kumari**

Java Full Stack Developer | MCA Graduate

GitHub: [@ankitakr9](https://github.com/ankitakr9)

---

### Built to Explore. Designed to Manage. Developed to Learn. 🚀
