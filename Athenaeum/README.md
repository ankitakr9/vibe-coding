# 📚 Athenaeum — Web-Based Library Management System

**Athenaeum** is a full-stack, web-based Library Management System designed to simplify library operations, book cataloging, circulation management, and member administration.

The application provides separate experiences for Librarians/Admins and Library Members through Role-Based Access Control (RBAC). Librarians can manage book inventories, monitor borrowing activities, track overdue fines, and manage members, while members can browse the catalog, borrow available books, and manage their loans.

Built using React, TypeScript, Firebase Authentication, and Cloud Firestore, Athenaeum provides real-time data synchronization and secure access to library resources.

---

## 📸 Application Screenshots

### 1. Library Dashboard
The main dashboard provides an overview of the library and its available resources.

![Library Dashboard](docs/screenshots/library-dashboard.png)

### 2. Book Catalog
Browse books using shelf grid or table layouts with search and category filters.

![Book Catalog](docs/screenshots/book-catalog.png)

### 3. Admin Inventory Management
Librarians can add, edit, delete, and manage book records and inventory.

![Admin Inventory](docs/screenshots/admin-inventory.png)

### 4. Member Dashboard
Members can view their borrowed books, loan information, and due dates.

![Member Dashboard](docs/screenshots/member-dashboard.png)

### 5. Circulation & Fine Management
Manage book issues, returns, overdue records, and outstanding fines.

![Circulation and Fines](docs/screenshots/circulation-fines.png)

---

## ✨ Key Features

### 🔐 Authentication & Role-Based Access Control
- Google Sign-In using Firebase Authentication.
- Separate Librarian/Admin and Member roles.
- Role-based access to library operations.
- Admin-to-Member view switcher for testing both workflows.
- Role-enforced Firestore Security Rules.

### 📖 Book Catalog & Search
- Browse books using shelf grid and table views.
- Search books by title, author, ISBN, or shelf call number.
- Filter books by category and availability.
- Display book details and available copy counts.
- Real-time catalog updates.

### 🛠️ Admin Module — Inventory Management
- Add new books to the catalog.
- Edit existing book information.
- Delete book records when no active loans exist.
- Validate ISBN numbers and shelf call numbers.
- Validate publication years and copy counts.
- Seed a starter catalog of 10 books with one click.
- Maintain accurate book inventory.

### 📚 Member Module — Borrow & Return
- Borrow available books.
- Choose loan periods of 7, 14, or 21 days.
- Return borrowed books.
- View current and previous loans.
- Automatically synchronize loan records and available book copies.
- Prevent borrowing when copies are unavailable.

### 🔄 Circulation Desk & Fine Tracking
- Track book issue dates and due dates.
- Record return dates.
- Calculate overdue fines at $1.50 per day.
- Process book returns on behalf of members.
- Extend or adjust due dates.
- Mark fines as settled.
- Monitor overdue books and unpaid fines.

### 👥 Member Directory
- View registered library members.
- Monitor active and overdue loan counts.
- Track unpaid fine totals.
- Manage Librarian privileges.
- Maintain organized member records.

---

## 🔒 Security & Data Management

Athenaeum uses Firebase services to manage authentication, library records, and member information.

Key implementation concepts include:

- Firebase Authentication with Google Sign-In.
- Cloud Firestore for persistent data storage.
- Role-based access control.
- Firestore Security Rules for authorization.
- Atomic batch writes for synchronized book and loan updates.
- Real-time Firestore listeners.
- Schema validation for data integrity.
- Isolated private contact records.
- Protection against deleting books with active loans.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Icons | Lucide Icons |
| Build Tool | Vite |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Security | Firestore Security Rules |
| Data Management | Atomic Batch Writes, Real-Time Listeners |
| Development Tools | VS Code, Git, GitHub |

---

## 📂 Project Structure

```text
Athenaeum/
│
├── docs/
│   └── screenshots/
│       ├── library-dashboard.png
│       ├── book-catalog.png
│       ├── admin-inventory.png
│       ├── member-dashboard.png
│       └── circulation-fines.png
│
├── src/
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
cd vibe-coding/Athenaeum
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

Never commit private credentials or secret keys to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

---

## 🎯 Project Objective

The objective of Athenaeum is to demonstrate how a modern library management platform can simplify traditional library operations through digital cataloging, automated circulation, and real-time inventory management.

The project focuses on:

- Full-stack application development.
- Authentication and authorization.
- Role-based access control.
- CRUD operations.
- Book inventory management.
- Borrowing and return workflows.
- Fine calculation and tracking.
- Real-time database synchronization.
- Data validation and security.

---

## 🚀 Future Enhancements

- Book reservation and waiting lists.
- Email notifications for upcoming due dates.
- Automated overdue reminders.
- Advanced borrowing analytics.
- Barcode-based book identification.
- PDF library reports.
- Book recommendation functionality.

---

## 👩‍💻 Developed As Part Of

**Vibe Coding | AI-Assisted Development Portfolio**

A practical development portfolio focused on building real-world applications through AI-assisted development, experimentation, debugging, and continuous learning.

**GitHub:** [ankitakr9](https://github.com/ankitakr9)

---

⭐ If you find this project interesting, consider giving the repository a star!