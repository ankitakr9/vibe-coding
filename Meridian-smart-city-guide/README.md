# 🌆 Meridian Smart City Guide

### Discover. Explore. Save. Experience.

Meridian Smart City Guide is a full-stack web application designed to help travelers and residents discover curated city information, including **hotels, restaurants, and tourist attractions** across multiple cities and neighborhoods.

The platform provides an interactive directory where users can search and filter destinations, explore detailed place information, save favorite locations to personal itineraries, and share their travel experiences through reviews.

An integrated Admin Management Console allows authorized administrators to manage city listings, update destination information, and control publication visibility.

---

## 📸 Screenshots

### 1. City Guide Dashboard

![City Guide Dashboard](./docs/screenshots/city-guide-dashboard.png)

### 2. Explore Places & Search

![Explore Places](./docs/screenshots/explore-places.png)

### 3. Place Details

![Place Details](./docs/screenshots/place-details.png)

### 4. Admin Management Console

![Admin Management Console](./docs/screenshots/admin-console.png)

---

## ✨ Key Features

### 🗺️ City Discovery & Exploration

- Explore curated hotels, restaurants, and tourist attractions.
- Discover places across multiple cities and neighborhoods.
- Search destinations using keywords.
- Filter places by city, neighborhood, category, and price tier.
- Browse featured destinations.
- View detailed place information, including address, operating hours, ratings, highlights, and official website links.

### 🔐 Authentication & User Profiles

- Google Sign-In using Firebase Authentication.
- Automatic authentication session management.
- First-time traveler profile onboarding.
- Personalized traveler profiles.
- Manage profile information and travel preferences.

### ❤️ Saved Itinerary

- Bookmark favorite destinations.
- Maintain a personal saved places collection.
- Add private travel notes to saved locations.
- Access saved destinations through a personalized itinerary.

### ⭐ Traveler Field Notes

- Publish reviews for visited destinations.
- Submit ratings and written comments.
- Associate reviews with specific places.
- Support review moderation through administrator controls.

### 🛠️ Admin Management Console

- Role-based administrator access.
- Publish the curated starter catalog to Firestore.
- Add new city directory listings.
- Update existing destination information.
- Archive or publish places.
- Delete unwanted listings.
- Moderate traveler reviews.
- Manage the city directory through an administrative interface.

### 🔒 Security & Data Validation

- Firestore security rules enforce role-based access control.
- Separate storage for public profile information and private email data.
- Client-side and server-side data validation.
- Restricted access to private traveler information.
- Immutable ownership and creation fields.
- Server-generated timestamps.
- Structured Firestore error handling.

---

## 🏗️ Project Architecture

The application follows a **layered client-server / Backend-as-a-Service (BaaS) architecture** using React, TypeScript, Tailwind CSS, Vite, and Firebase.

### Architecture Layers

**1. Presentation Layer**

- React components
- Header and Hero Section
- Directory Grid
- Cities View
- Saved Itinerary View
- Place Details Modal
- Profile Modal
- Admin Console
- Error Boundary

**2. State & Authentication Context Layer**

- AuthContext
- Firebase authentication session listener
- Google Sign-In using `signInWithPopup()`
- Admin role verification
- Traveler profile onboarding

**3. Data Access & Validation Layer**

- `cityGuideService.ts`
- `types/cityGuide.ts`
- Client-side data validation
- Firestore query filtering and limits
- Structured error handling

**4. Cloud Backend & Security Layer**

- Firebase Authentication
- Cloud Firestore
- Firestore Security Rules
- Role-Based Access Control (RBAC)
- Database-level validation and access restrictions

### Architecture Flow

```text
             USER INTERFACE
                    |
                    ▼
          React + TypeScript
                    |
                    ▼
          Authentication Context
               AuthContext
                    |
                    ▼
         Data Access & Validation
          cityGuideService.ts
                    |
                    ▼
             Firebase
          ┌─────────┴──────────┐
          ▼                    ▼
   Firebase Auth         Cloud Firestore
          |                    |
    Google Sign-In       Database Collections
                               |
                               ▼
                       Firestore Security
                             Rules
```

---

## 🗄️ Database Schema

The application uses **Cloud Firestore**, a NoSQL document database.

The database contains three main top-level collections and three subcollections.

### 1. `places/{placeId}` – City Directory Listings

Stores information about hotels, restaurants, and tourist attractions.

| Field        | Type      | Description                             |
| ------------ | --------- | --------------------------------------- |
| placeId      | String    | Unique document identifier              |
| name         | String    | Place name                              |
| category     | String    | Hotel, restaurant, or attraction        |
| city         | String    | City name                               |
| neighborhood | String    | Neighborhood name                       |
| address      | String    | Place address                           |
| summary      | String    | Short description                       |
| description  | String    | Detailed description                    |
| priceTier    | String    | Price category ($ to $$$$)              |
| rating       | Number    | Place rating                            |
| hours        | String    | Operating hours or check-in information |
| highlights   | Array     | Important place highlights              |
| imageUrl     | String    | Place image URL                         |
| website      | String    | Official website                        |
| featured     | Boolean   | Featured destination status             |
| status       | String    | Published or archived                   |
| createdBy    | String    | Admin UID                               |
| createdAt    | Timestamp | Creation timestamp                      |
| updatedAt    | Timestamp | Last update timestamp                   |

### 2. `places/{placeId}/reviews/{reviewId}` – Traveler Reviews

Stores traveler ratings and reviews associated with a particular place.

| Field      | Type      | Description           |
| ---------- | --------- | --------------------- |
| placeId    | String    | Associated place ID   |
| authorId   | String    | Reviewer's user ID    |
| authorName | String    | Reviewer's name       |
| rating     | Number    | Rating from 1 to 5    |
| comment    | String    | Review comment        |
| visitDate  | String    | Visit month           |
| status     | String    | Visible or hidden     |
| createdAt  | Timestamp | Creation timestamp    |
| updatedAt  | Timestamp | Last update timestamp |

### 3. `users/{userId}` – Traveler Profile

Stores non-sensitive traveler profile information.

| Field             | Type      | Description              |
| ----------------- | --------- | ------------------------ |
| uid               | String    | User ID                  |
| displayName       | String    | Traveler name            |
| homeCity          | String    | Home city                |
| preferredCategory | String    | Preferred place category |
| bio               | String    | Traveler biography       |
| createdAt         | Timestamp | Creation timestamp       |
| updatedAt         | Timestamp | Last update timestamp    |

### 4. `users/{userId}/private/info` – Private User Information

Stores sensitive account information separately from the public profile.

| Field     | Type      | Description            |
| --------- | --------- | ---------------------- |
| uid       | String    | User ID                |
| email     | String    | Verified email address |
| createdAt | Timestamp | Creation timestamp     |
| updatedAt | Timestamp | Last update timestamp  |

### 5. `users/{userId}/savedPlaces/{placeId}` – Personal Saved Itinerary

Stores bookmarked places and private travel notes.

| Field         | Type      | Description            |
| ------------- | --------- | ---------------------- |
| userId        | String    | Owner's user ID        |
| placeId       | String    | Saved place ID         |
| placeName     | String    | Place name             |
| placeCity     | String    | Place city             |
| placeCategory | String    | Place category         |
| note          | String    | Private itinerary note |
| createdAt     | Timestamp | Creation timestamp     |
| updatedAt     | Timestamp | Last update timestamp  |

### 6. `admins/{adminId}` – Administrator Registry

Stores administrator role information.

| Field     | Type      | Description                   |
| --------- | --------- | ----------------------------- |
| uid       | String    | Administrator UID             |
| grantedBy | String    | UID of granting administrator |
| createdAt | Timestamp | Creation timestamp            |

### Entity Relationship Summary

```text
             PLACES
                |
                | 1 : Many
                ▼
              REVIEWS

              USERS
                |
        ┌───────┼──────────┐
        |       |          |
        ▼       ▼          ▼
    PRIVATE   SAVED      PROFILE
     INFO     PLACES

              ADMINS
                |
                | Manages
                ▼
              PLACES
```

---

## 🔐 Security Implementation

The application uses Firebase Authentication and Firestore Security Rules to protect user data and administrative operations.

- **Role-Based Access Control (RBAC):** Only verified administrators can manage master city listings.
- **Google Authentication:** Users authenticate through Google's identity provider.
- **Private Information Isolation:** Email addresses are stored separately from public profile information.
- **Ownership Validation:** Users can manage their own profiles, saved places, and reviews.
- **Server-Side Validation:** Firestore rules enforce required fields, data types, allowed values, and ownership restrictions.
- **Admin Verification:** Administrator privileges are verified through a trusted administrator registry or configured owner email.
- **Timestamp Protection:** Creation timestamps and ownership fields are protected against unauthorized modification.

---

## 🛠️ Technology Stack

| Technology                | Purpose                                |
| ------------------------- | -------------------------------------- |
| React                     | Frontend user interface                |
| TypeScript                | Type-safe application development      |
| Tailwind CSS              | Responsive styling                     |
| Vite                      | Frontend development and build tool    |
| Firebase Authentication   | User authentication                    |
| Google Sign-In            | Authentication provider                |
| Cloud Firestore           | NoSQL database                         |
| Firestore Security Rules  | Database access control                |
| Git & GitHub              | Version control and project management |
| Google AI Studio (Gemini) | AI-assisted development                |

---

## 📂 Project Structure

```text
Meridian-Smart-City-Guide/
│
├── docs/
│   └── screenshots/
│       ├── city-guide-dashboard.png
│       ├── explore-places.png
│       ├── place-details.png
│       └── admin-console.png
│
├── src/
│   ├── components/
│   ├── context/
│   ├── services/
│   ├── types/
│   └── assets/
│
├── firestore.rules
├── firebase-blueprint.json
├── package.json
├── vite.config.ts
└── README.md
```

_Note: This is a representative structure. Adjust the folders and filenames to match the actual project._

---

## ⚙️ Installation & Setup

### Prerequisites

- Node.js
- npm
- Firebase project
- Google Authentication enabled in Firebase
- Cloud Firestore database configured

### 1. Clone the Repository

```bash
git clone <repository-url>
```

### 2. Navigate to the Project

```bash
cd Meridian-Smart-City-Guide
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Firebase

Create or configure the Firebase application credentials using the configuration approach already present in the project.

Enable:

- Firebase Authentication
- Google Sign-In provider
- Cloud Firestore

Deploy the project's Firestore security rules before using database operations.

### 5. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in your terminal.

---

## 🎯 Learning Outcomes

Through this project, I explored:

- Building a React application using TypeScript.
- Creating reusable frontend components.
- Implementing Google authentication with Firebase.
- Working with Cloud Firestore collections and subcollections.
- Designing a NoSQL database schema.
- Implementing role-based access control.
- Managing user profiles and private information.
- Building search and filtering functionality.
- Implementing CRUD operations.
- Writing Firestore Security Rules.
- Organizing application logic into service and context layers.
- Developing an AI-assisted application using Google AI Studio.

---

## 🚀 Future Enhancements

- Interactive maps and location-based discovery.
- Advanced travel itinerary planning.
- More personalized destination recommendations.
- Advanced review analytics.
- Additional city and destination coverage.
- Improved travel planning features.

---

## 👩‍💻 Development Approach

This project was developed as part of my AI-assisted development and practical learning journey.

Google AI Studio (Gemini) was used as a development assistant for code generation, feature exploration, and implementation support.

The application was run and tested locally, with its project documentation and source code maintained on GitHub.

---

## 👩‍💻 Author

**Ankita Kumari**

MCA Graduate | Java Full Stack Developer in Training

GitHub: https://github.com/ankitakr9

---

### Explore More. Build More. Keep Learning. 🚀
