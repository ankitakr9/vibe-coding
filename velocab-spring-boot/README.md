# 🚖 VeloCab – Online Cab Booking & Fleet Dispatch System

### A Java Full Stack Application | Spring Boot | MySQL | Hibernate | Spring Security

VeloCab is a full-stack online cab booking and fleet dispatch application developed using Java, Spring Boot, MySQL, Hibernate, Spring Security, and Thymeleaf.

The application provides a platform where riders can book cabs, calculate estimated fares, track their bookings, and manage their trip history. Administrators can manage drivers, vehicles, bookings, and dispatch operations through a dedicated dashboard.

---

## 📸 Application Screenshots

### 1. Home / Booking Page

![VeloCab Home](docs/screenshots/home.png)

### 2. Cab Booking & Fare Estimation

![Cab Booking](docs/screenshots/booking.png)

### 3. Live Booking Tracking

![Live Tracking](docs/screenshots/trip-tracking.png)

### 4. Admin Dashboard

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

---

## ✨ Key Features

### 👤 Rider Module
- User registration and login.
- Secure authentication using Spring Security.
- Pickup and drop-off location selection.
- Browser GPS location support.
- Automatic distance and travel-time estimation.
- Fare calculation for different vehicle categories.
- Book a cab and view booking details.
- View previous and active trips.
- Cancel bookings before the trip begins.

### 🚕 Vehicle Categories

- VeloCab Go – Economy
- VeloCab Comfort
- VeloCab XL – SUV
- VeloCab Premier

### 📍 Booking Tracking
- Track booking status.
- View assigned driver information.
- View vehicle details.
- Check estimated fare and trip information.
- Follow the booking lifecycle.

### 🛠️ Admin Module
- Admin dashboard with operational statistics.
- View available drivers.
- Manage driver information.
- Add, update, and remove drivers.
- Assign drivers to incoming bookings.
- Update booking statuses.
- Monitor completed trips and revenue.

---

## 🏗️ Technology Stack

| Technology | Purpose |
|---|---|
| Java 17 | Backend programming |
| Spring Boot 3.4.2 | Application framework |
| Spring MVC | Web application architecture |
| Spring Security 6 | Authentication and authorization |
| Hibernate ORM | Object-relational mapping |
| Spring Data JPA | Database operations |
| MySQL 8 | Relational database |
| Thymeleaf | Server-side HTML rendering |
| HTML5 | Page structure |
| CSS3 | Styling |
| JavaScript | Client-side interactions |
| Maven | Dependency management and build |

---

## 🏛️ Application Architecture

VeloCab follows a layered Spring Boot MVC architecture.

```text
             USER / ADMIN
                   |
                   v
          THYMELEAF FRONTEND
                   |
                   v
          SPRING SECURITY 6
          Authentication
          Authorization
          Role Management
                   |
                   v
           SPRING MVC LAYER
          Controllers
                   |
                   v
             SERVICE LAYER
          Business Logic
          Fare Calculation
          Booking Management
          Driver Dispatch
                   |
                   v
          SPRING DATA JPA
          HIBERNATE ORM
          Repositories
                   |
                   v
              MYSQL 8
          users
          drivers
          bookings
```

### Architecture Layers

**1. Presentation Layer**
- Thymeleaf templates.
- HTML, CSS and JavaScript.
- Displays booking pages, trip history and admin dashboard.

**2. Controller Layer**
- `AuthController`
- `BookingController`
- `AdminController`

Handles HTTP requests and connects the presentation layer with business services.

**3. Service Layer**
- `UserService`
- `BookingService`
- `DriverService`
- `LocationPricingService`

Contains application business logic, booking operations, driver assignment and fare calculation.

**4. Persistence Layer**
- Spring Data JPA repositories.
- Hibernate ORM.
- MySQL database.

Handles database communication and entity persistence.

---

## 🗄️ Database Schema

The application uses three main relational tables.

### 1. Users Table

Stores rider and administrator information.

| Column | Description |
|---|---|
| id | Primary key |
| full_name | User's full name |
| email | Unique login email |
| phone | Contact number |
| password_hash | BCrypt encrypted password |
| role | RIDER or ADMIN |
| created_at | Account creation timestamp |
| updated_at | Last update timestamp |

### 2. Drivers Table

Stores driver and vehicle information.

| Column | Description |
|---|---|
| id | Primary key |
| full_name | Driver name |
| phone | Driver contact |
| vehicle_class | ECONOMY, COMFORT, SUV, PREMIER |
| vehicle_model | Vehicle model |
| plate_number | Unique vehicle registration number |
| status | AVAILABLE, ON_TRIP, OFFLINE |
| rating | Driver rating |
| total_trips | Completed trip count |
| current_lat | Current latitude |
| current_lng | Current longitude |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### 3. Bookings Table

Stores cab booking and trip information.

| Column | Description |
|---|---|
| id | Primary key |
| rider_id | Foreign key referencing users |
| driver_id | Foreign key referencing drivers |
| pickup_address | Pickup location |
| pickup_lat | Pickup latitude |
| pickup_lng | Pickup longitude |
| dropoff_address | Drop-off location |
| dropoff_lat | Drop-off latitude |
| dropoff_lng | Drop-off longitude |
| vehicle_class | Selected cab category |
| distance_km | Estimated distance |
| duration_min | Estimated travel time |
| estimated_fare | Calculated fare |
| status | Booking status |
| notes | Additional instructions |
| created_at | Booking creation timestamp |
| updated_at | Last update timestamp |

### Entity Relationships

```text
          USERS
            |
            | 1
            |
            | N
         BOOKINGS
            |
            | N
            |
            | 1
          DRIVERS
```

- One rider can create multiple bookings.
- One driver can be associated with multiple bookings over time.
- A booking belongs to one rider.
- A booking can have zero or one assigned driver.

---

## 🔐 Security Implementation

- Spring Security 6.
- BCrypt password hashing.
- Role-based authorization.
- Separate RIDER and ADMIN roles.
- Form-based authentication.
- CSRF protection.
- Session-based login and logout.
- Booking ownership validation.

---

## 🧮 Fare Calculation

The application estimates trip distance using the Haversine formula and applies an urban road-distance factor.

Estimated travel time is calculated using an average city speed.

The fare calculation follows:

```text
Fare = Base Fare
     + (Distance × Per KM Rate)
     + (Duration × Per Minute Rate)
```

The final fare is subject to the minimum fare for the selected vehicle category.

---

## ⚙️ Installation & Setup

### Prerequisites

- Java 17+
- Maven 3.9+
- MySQL 8+
- VS Code / IntelliJ IDEA / Eclipse

### Step 1: Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

### Step 2: Navigate to the Project

```bash
cd vibe-coding/velocab-spring-boot
```

### Step 3: Create MySQL Database

```sql
CREATE DATABASE velocab_db;
```

### Step 4: Configure Database Credentials

Update `src/main/resources/application.properties` with your MySQL username and password.

### Step 5: Build the Project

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

---

## 🔑 Demo Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@velocab.com | Admin@123 |
| Rider | rider@velocab.com | Rider@123 |

Demo accounts are initialized when the users table is empty.

---

## 📂 Project Structure

```text
velocab-spring-boot/
│
├── src/main/java/com/velocab/
│   │
│   ├── controller/
│   │   ├── AuthController.java
│   │   ├── BookingController.java
│   │   └── AdminController.java
│   │
│   ├── model/
│   │   ├── User.java
│   │   ├── Driver.java
│   │   ├── Booking.java
│   │   ├── Role.java
│   │   ├── VehicleClass.java
│   │   ├── DriverStatus.java
│   │   └── BookingStatus.java
│   │
│   ├── repository/
│   │   ├── UserRepository.java
│   │   ├── DriverRepository.java
│   │   └── BookingRepository.java
│   │
│   ├── service/
│   │   ├── UserService.java
│   │   ├── DriverService.java
│   │   ├── BookingService.java
│   │   ├── LocationPricingService.java
│   │   └── DataInitializer.java
│   │
│   ├── security/
│   │   ├── SecurityConfig.java
│   │   └── CustomUserDetailsService.java
│   │
│   └── dto/
│       ├── RegisterRequest.java
│       ├── BookingRequest.java
│       ├── DriverRequest.java
│       └── FareEstimateResponse.java
│
├── src/main/resources/
│   ├── templates/
│   ├── static/
│   ├── application.properties
│   └── schema.sql
│
├── docs/
│   └── screenshots/
│
├── pom.xml
└── README.md
```

---

## 🎯 Learning Outcomes

Through this project, I explored:

- Building a Java web application using Spring Boot.
- Implementing MVC architecture.
- Developing REST-style endpoints and web controllers.
- Managing relational databases using Hibernate and JPA.
- Creating entity relationships using `@ManyToOne`.
- Implementing authentication and authorization using Spring Security.
- Applying BCrypt password encryption.
- Managing business logic using service classes.
- Performing database operations using Spring Data JPA.
- Working with Maven and MySQL.

---

## 👩‍💻 Developer

**Ankita Kumari**

MCA Graduate | Java Full Stack Developer

GitHub: https://github.com/ankitakr9

---

### 🚀 VeloCab – Connecting Riders, Drivers, and Smart Fleet Management.