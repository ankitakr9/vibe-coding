# ✈️ Meridian Air — Airline Reservation System

**Meridian Air** is a full-stack, web-based Airline Reservation System designed to simplify flight discovery, seat selection, ticket booking, and airline operations management.

The application provides an end-to-end passenger booking experience where authenticated users can search scheduled flights, explore aircraft cabin layouts, select available seats, book tickets, and access digital boarding passes.

It also includes a dedicated administrator console for managing flight schedules, fares, departure gates, operational statuses, passenger reservations, and revenue information.

Built using React, TypeScript, Firebase Authentication, and Cloud Firestore, Meridian Air combines interactive user interfaces with real-time data synchronization and secure booking workflows.

---

## 📸 Application Screenshots

### 1. Flight Search & Timetable

Explore scheduled flights using origin, destination, departure date, cabin class, and operational status filters.

![Flight Search and Timetable](docs/screenshots/flight-search.png)

### 2. Interactive Aircraft Seat Selection

Explore the 56-seat aircraft cabin layout, including Business Suite and Main Economy sections, with real-time seat availability.

![Aircraft Seat Selection](docs/screenshots/seat-selection.png)

### 3. Passenger Booking

Enter passenger information and travel document details to complete the flight reservation process.

![Passenger Booking](docs/screenshots/passenger-booking.png)

### 4. Digital Boarding Pass & My Bookings

View confirmed reservations, unique PNR references, flight information, and manage existing bookings.

![Digital Boarding Pass](docs/screenshots/boarding-pass.png)

### 5. Airline Admin Dashboard

Manage flight schedules, fares, departure gates, flight statuses, passenger reservations, and revenue metrics.

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

---

## ✨ Key Features

### 🔎 Flight Search & Timetable

- Search flights by origin and destination airports.
- Filter flights by departure date.
- Select Economy or Business cabin class.
- Filter flights by operational status.
- Sort results by departure time.
- Sort flights by ticket fare.
- Sort by remaining seat availability.
- View scheduled flight information and availability.

### 💺 Interactive Aircraft Seat Map

- Interactive 56-seat aircraft layout.
- Business Suite configuration with Rows 1–2 in a 2–2 arrangement.
- Main Economy configuration with Rows 3–10 in a 3–3 arrangement.
- Real-time seat availability updates.
- Visual distinction between available and occupied seats.
- Seat selection based on cabin class.
- Seat occupancy synchronization to prevent double-booking.

### 🎫 Ticket Booking & Digital Boarding Passes

- Authenticated passenger booking.
- Passenger and travel document information.
- Interactive seat selection.
- Automatic six-character PNR generation.
- Digital boarding pass generation.
- View reservations under My Bookings.
- Cancel existing reservations.
- Automatically release cancelled seats back into flight inventory.

### 🛫 Airline Operations Admin Console

- Administrator-only dashboard.
- Create new flight schedules.
- Edit existing flight information.
- Publish scheduled flights.
- Delete flight records.
- Update ticket fares.
- Manage departure gates.
- Update flight operational statuses:
  - Scheduled
  - Boarding
  - Delayed
  - Cancelled
- Load sample route schedules.
- Monitor passenger reservations.
- View revenue metrics.

---

## 🔐 Architecture & Security

Meridian Air uses Firebase services to manage user authentication, flight information, seat availability, and passenger reservations.

Key implementation concepts include:

- Firebase Authentication with Google Sign-In.
- Cloud Firestore for persistent application data.
- Real-time Firestore listeners for flight and seat availability.
- Atomic database batch writes for booking operations.
- Synchronized booking records, seat locks, and flight seat counts.
- Unique PNR generation for reservations.
- Non-identifying seat occupancy records.
- Owner-scoped access to passenger information.
- Administrator-specific permissions.
- Firestore Security Rules for access control.
- Server-side validation of booking fares against flight cabin pricing.
- Restricted flight management operations for authorized administrators.

**Important:** This project is an educational airline reservation simulation. Production airline booking systems require additional server-side transaction controls, payment processing security, operational integrations, and comprehensive concurrency testing.

---

## 🛠️ Technology Stack

| Category          | Technologies                  |
| ----------------- | ----------------------------- |
| Frontend          | React, TypeScript             |
| Styling           | Tailwind CSS                  |
| Authentication    | Firebase Authentication       |
| Database          | Cloud Firestore               |
| Real-Time Updates | Firestore Real-Time Listeners |
| Security          | Firestore Security Rules      |
| Data Management   | Atomic Batch Writes           |
| Development Tools | VS Code, Git, GitHub          |

---

## 📂 Project Structure

```text
Meridian-Air/
│
├── docs/
│   └── screenshots/
│       ├── flight-search.png
│       ├── seat-selection.png
│       ├── passenger-booking.png
│       ├── boarding-pass.png
│       └── admin-dashboard.png
│
├── src/
│
├── public/
│
├── .env.example
├── .gitignore
├── package.json
├── index.html
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- A Firebase project

### 1. Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

### 2. Navigate to the Project

```bash
cd vibe-coding/Meridian-Air
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Firebase

Create a Firebase project and configure:

- Firebase Authentication.
- Google Sign-In provider.
- Cloud Firestore.
- Firestore Security Rules.

Configure the Firebase client settings using the environment variables expected by the application's Firebase configuration file.

Never commit private credentials, service account keys, or secret keys to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

---

## 🎯 Project Objective

The primary objective of Meridian Air is to demonstrate how a modern airline reservation platform can manage flight discovery, aircraft seat inventory, passenger bookings, and administrative operations.

The project focuses on:

- Full-stack application development.
- Authentication and authorization.
- Role-Based Access Control.
- Flight search and filtering.
- Interactive seat selection.
- Booking and cancellation workflows.
- Real-time seat availability.
- Transaction consistency.
- Passenger data protection.
- Airline operations management.

---

## 🚀 Future Enhancements

- Online payment gateway integration.
- Email booking confirmations.
- PDF boarding pass downloads.
- QR-code boarding passes.
- Flight status notifications.
- Passenger check-in functionality.
- Flight cancellation and refund workflows.
- Advanced booking analytics.
- Multi-airline and multi-airport support.

---

## 👩‍💻 Developed As Part Of

**Vibe Coding | AI-Assisted Development Portfolio**

A practical development portfolio focused on building real-world applications through AI-assisted development, experimentation, debugging, customization, and continuous learning.

**GitHub:** [@ankitakr9](https://github.com/ankitakr9)

---

⭐ If you find this project interesting, consider giving the repository a star!

**Explore. Build. Experiment. Innovate.**
