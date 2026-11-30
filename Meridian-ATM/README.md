# 🏦 Meridian ATM Simulation System

**Meridian ATM Simulation System** is a web-based banking and ATM simulation platform designed to demonstrate secure banking operations, transaction management, and administrative account oversight.

The application provides customers with an interactive ATM experience where they can authenticate using Google Sign-In and a secure 4-digit ATM PIN to perform everyday banking operations such as cash withdrawals, deposits, balance inquiries, and PIN updates.

It also includes an administrative console for managing customer accounts, monitoring transactions, controlling cards, and maintaining banking operations.

---

## 📸 Application Screenshots

### 1. Welcome Screen
Displays the application landing page and customer entry point.

![Welcome Screen](docs/screenshots/welcome-screen.png)

### 2. ATM Terminal
Interactive ATM interface for accessing banking services and performing transactions.

![ATM Terminal](docs/screenshots/atm-terminal.png)

### 3. PIN Authentication
Secure 4-digit PIN authentication using an interactive keypad or physical keyboard.

![PIN Authentication](docs/screenshots/pin-authentication.png)

### 4. Transaction History
Displays customer transaction records with searchable and filterable statements.

![Transaction History](docs/screenshots/transaction-history.png)

### 5. Digital Receipt
Generates transaction receipts with unique reference numbers and transaction details.

![Digital Receipt](docs/screenshots/digital-receipt.png)

### 6. Admin Dashboard
Administrative interface for managing customer accounts, cards, balances, and transaction activity.

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

---

## ✨ Key Features

### 🔐 Authentication & Security
- Google Sign-In authentication.
- Additional 4-digit ATM PIN verification.
- Interactive PIN keypad and physical keyboard support.
- Salted SHA-256 PIN hashing.
- Automatic account lockout after three failed PIN attempts.
- Role-based access for customers and administrators.

### 💳 ATM Banking Operations
- Virtual EMV card selection.
- Cash withdrawals using predefined amounts.
- Custom withdrawals in multiples of $10.
- Cash and check deposits with optional transaction memos.
- Real-time balance inquiries.
- Secure ATM PIN updates.
- Configurable daily withdrawal limits.
- Cash denomination breakdown for withdrawals.

### 🧾 Transaction Management
- Persistent transaction history.
- Unique reference codes for transactions.
- Digital receipts.
- Receipt printing and text downloading.
- Searchable and filterable transaction statements.
- Credit and debit summaries.
- CSV transaction export.
- Append-only transaction ledger design.

### 🛠️ Administrative Console
- Create and provision customer accounts.
- View customer account information.
- Freeze and unfreeze ATM cards.
- Unlock accounts after PIN lockouts.
- Reset customer PINs.
- Configure daily withdrawal limits.
- Perform audited balance adjustments.
- Monitor system balances and audit logs.
- Close or remove customer accounts.

---

## 🔒 Security & Architecture

The application uses Firebase services and database-level security mechanisms to manage authentication, account data, and transactions.

Key implementation details:

- Firebase Authentication for Google Sign-In.
- Cloud Firestore for persistent application data.
- Salted SHA-256 hashing for ATM PIN storage.
- Firestore Security Rules for access control.
- Owner-scoped access to customer information.
- Role-based authorization for administrative operations.
- Atomic database batch operations to synchronize account balances and transaction records.
- Transaction ledger designed to preserve transaction history.

**Note:** This project is an educational banking simulation, not a production banking system. Production applications require additional security controls, trusted server-side transaction processing, and stronger password/PIN hashing algorithms.

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript |
| Styling | Tailwind CSS |
| Build Tool | Vite |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Security | Firestore Security Rules, SHA-256 |
| Development Tools | VS Code, Git, GitHub |

---

## 📂 Project Structure

```text
Meridian-ATM/
│
├── docs/
│   └── screenshots/
│       ├── welcome-screen.png
│       ├── atm-terminal.png
│       ├── pin-authentication.png
│       ├── transaction-history.png
│       ├── digital-receipt.png
│       └── admin-dashboard.png
│
├── src/
│   ├── assets/
│   │   └── images/
│   ├── components/
│   │   ├── AdminConsole.tsx
│   │   ├── AtmTerminal.tsx
│   │   ├── EmvCard.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── OpenAccountModal.tsx
│   │   ├── ReceiptModal.tsx
│   │   ├── SecurityPinPanel.tsx
│   │   ├── TransactionHistory.tsx
│   │   └── WelcomeScreen.tsx
│   │
│   ├── lib/
│   │   ├── atmService.ts
│   │   ├── crypto.ts
│   │   └── firebase.ts
│   │
│   ├── types/
│   │   └── atm.ts
│   │
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
│
├── .env.example
├── .gitignore
├── firestore.rules
├── firestore.rules.test.ts
├── index.html
├── package.json
├── security_spec.md
├── tsconfig.json
└── vite.config.ts
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git
- Firebase project

### 1. Clone the Repository

```bash
git clone https://github.com/ankitakr9/vibe-coding.git
```

### 2. Navigate to the Project

```bash
cd vibe-coding/Meridian-ATM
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

Configure the Firebase client settings using the environment variables expected by `src/lib/firebase.ts`.

Never commit private credentials or secret keys to GitHub.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local development URL displayed in your terminal.

---

## 🎯 Project Objective

The main objective of Meridian ATM Simulation System is to demonstrate how digital banking and ATM workflows can be implemented using modern frontend technologies and cloud-based backend services.

The project focuses on:

- Authentication and authorization.
- Banking transaction workflows.
- Account and balance management.
- Transaction history and auditability.
- Database security and access control.
- Administrative banking operations.
- Responsive and interactive user interfaces.

---

## 🚀 Future Enhancements

- Backend API integration for trusted transaction processing.
- Advanced fraud detection.
- Multi-currency support.
- Enhanced transaction analytics.
- Improved automated security testing.
- Additional banking services.

---

## 👩‍💻 Developed As Part Of

**Vibe Coding | AI-Assisted Development Portfolio**

A practical development portfolio focused on building real-world applications through AI-assisted development, experimentation, debugging, and continuous learning.

**GitHub:** [ankitakr9](https://github.com/ankitakr9)

---

⭐ If you find this project interesting, consider giving the repository a star!