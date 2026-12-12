# Meridian Supply — Java Spring Boot + MySQL + Hibernate + Spring Security + Thymeleaf

Complete Java 17 / Spring Boot 3.4 Supply Chain Management System implementing:

- **Spring Boot 3.4 & Spring MVC**
- **Hibernate ORM (Spring Data JPA)** with `@Entity`, `@ManyToOne`, `@OneToOne`, and `@Transactional` stock synchronization
- **MySQL 8** relational database (`users`, `products`, `supply_orders`, `feedback`)
- **Spring Security 6** with `BCryptPasswordEncoder`, role-based access (`ROLE_ADMIN` vs `ROLE_USER`), CSRF protection, and login/registration
- **Thymeleaf** server-side HTML templates with `thymeleaf-extras-springsecurity6`

## Prerequisites

- Java 17+ (`java -version`)
- Apache Maven 3.9+ (`mvn -version`)
- MySQL 8.0+ running locally on port `3306`

## Quick Start

1. Set your MySQL credentials via environment variables (or update `src/main/resources/application.properties`):

```bash
export MYSQL_USER=root
export MYSQL_PASSWORD=your_mysql_password
```

2. Run the Spring Boot application from the `spring-boot-app` directory:

```bash
mvn spring-boot:run
```

3. Open `http://localhost:8080` in your browser.

## Default Seed Accounts (Development)

Created automatically on first startup when the `users` table is empty (override via `SEED_*` env vars):

- **Admin**: `admin@meridian.local` / `Admin@12345`
- **Buyer**: `buyer@meridian.local` / `Buyer@12345`

## Key Modules

- **Admin (`/admin/**`)**: Operations dashboard, Product inventory CRUD & quick restock, Order fulfillment (`PENDING → APPROVED → SHIPPED → DELIVERED` or `CANCELLED` with stock restore), and Received-goods quality feedback review.
- **Buyer (`/buyer/**`)**: Live product availability catalog with search/category filtering, atomic order placement, order lifecycle tracking, pending order cancellation, and delivered-goods inspection feedback.
