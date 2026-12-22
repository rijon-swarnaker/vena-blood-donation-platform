# 🩸 Vena – Blood Donation Platform

A modern, full-stack blood donation management platform designed to connect blood donors with people in need. Vena simplifies blood donation requests, donor discovery, donation tracking, and fundraising through a secure and user-friendly web application.

The platform provides dedicated experiences for Donors, Volunteers, and Administrators with role-based access control and secure API authentication.

---

## 🌐 Project Overview

**Vena** aims to make blood donation more accessible, organized, and efficient.

Users can discover blood donors, create and manage blood donation requests, track donation progress, and contribute funds to support the platform.

### 🎯 Project Goals

- Connect blood donors with people who need blood.
- Simplify blood donation request management.
- Help users discover donors by blood group and location.
- Provide role-based dashboards for platform management.
- Ensure secure authentication and protected API access.
- Support fundraising through secure online payments.

---

## ✨ Key Features

### 👤 User Authentication & Profile

- User registration and login.
- Secure authentication using Better Auth.
- User profile management.
- Profile avatar upload using ImageBB.
- Role-based access control.
- JWT-based API authentication.
- Account status management.

### 🩸 Donor Discovery

- Search donors by blood group.
- Filter donors by district and upazila.
- View donor information.
- Find potential donors based on location and blood group.

### 📋 Blood Donation Requests

- Create blood donation requests.
- View pending donation requests.
- View detailed donation request information.
- Edit and delete personal donation requests.
- Track donation status.
- Manage donation request history.
- Pagination and filtering.

**Donation Status:**
- Pending
- In Progress
- Done
- Canceled

### 📊 Role-Based Dashboard

Vena provides dedicated dashboards for different user roles.

#### 🩸 Donor
- View personal dashboard statistics.
- Create donation requests.
- Manage personal donation requests.
- Track donation progress.
- Update profile information.
- View donation history.

#### 🤝 Volunteer
- View donation requests.
- Filter and monitor donation requests.
- Update donation status.
- Access assigned volunteer dashboard features.

#### 🛡️ Admin
- View platform statistics.
- Manage registered users.
- Block and unblock users.
- Promote users to Volunteer or Admin.
- View and manage all donation requests.
- Monitor platform activities.

### 💳 Funding & Payments

- Support the platform through financial contributions.
- Select a contribution amount.
- Process payments securely using Stripe.
- View funding history and transaction information.

### 🤖 AI-Powered Chatbot

- Integrated Gemini API chatbot.
- Answers general blood donation questions.
- Provides information about donation eligibility, preparation, the donation process, and aftercare.
- Helps users navigate common blood donation topics.

*The chatbot is intended for general information and does not replace professional medical advice.*

### 📱 Responsive User Interface

- Modern and clean interface.
- Responsive dashboard layouts.
- Mobile-friendly navigation.
- Reusable UI components.
- Smooth animations and interactive elements.

---

## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| Next.js | React framework and App Router |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| shadcn/ui | Reusable UI components |
| Better Auth | Authentication |
| Lucide React | Icons |
| Motion | UI animations |
| ImageBB | Profile image hosting |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | REST API development |
| TypeScript | Type safety |
| MongoDB | Database |
| MongoDB Node.js Driver | Database operations |
| JWT | API authentication |
| Zod | Request validation |

### Third-Party Services

| Service | Purpose |
|---|---|
| Stripe | Online payments |
| Gemini API | AI chatbot |
| ImageBB | Image uploads |
| MongoDB Atlas | Cloud database |
| Vercel | Application deployment |

---

## 🏗️ Application Architecture

Vena follows a separated frontend and backend architecture.

```text
Vena Blood Donation Platform
│
├── Frontend
│   ├── Next.js
│   ├── TypeScript
│   ├── Tailwind CSS
│   ├── shadcn/ui
│   └── Better Auth
│
├── Backend
│   ├── Node.js
│   ├── Express.js
│   ├── TypeScript
│   ├── MongoDB
│   ├── JWT Authentication
│   └── Zod Validation
│
└── External Services
    ├── Stripe
    ├── Gemini API
    ├── ImageBB
    └── MongoDB Atlas
```

The frontend communicates with the backend through RESTful APIs. Protected API requests include JWT authentication, while the backend verifies user identity, account status, and permissions before granting access.

---

## 🔐 Authentication & Security

Security is an important part of Vena.

- Better Auth handles user authentication.
- JWT verification protects private backend APIs.
- Role-based authorization controls access to protected resources.
- Blocked users cannot access restricted platform features.
- Zod validates incoming request data.
- Sensitive credentials are stored in environment variables.
- MongoDB operations are handled through the official MongoDB Node.js driver.

### User Roles

| Role | Access |
|---|---|
| Donor | Manage personal profile and donation requests |
| Volunteer | View requests and update donation status |
| Admin | Manage users, requests, and platform activities |

---

## ⚙️ Getting Started

Follow these instructions to run the application locally.

### Prerequisites

Make sure you have installed:

- Node.js (LTS recommended)
- npm
- MongoDB Atlas account or MongoDB instance
- Git

You will also need API credentials for the external services used by the features you enable.

### 1. Clone the Project

```bash
git clone https://github.com/rijon-swarnaker/vena-blood-donation-platform.git

cd vena-blood-donation-platform
```

> The frontend and backend are maintained as separate projects. Open the corresponding project directory before running its setup commands.

### 2. Frontend Setup

Navigate to the frontend project directory:

```bash
cd blood-donation-client
```

Install dependencies:

```bash
npm install
```

Create a `.env.local` file using the environment variable names documented in the frontend `.env.example` file.

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

### 3. Backend Setup

Navigate to the backend project directory:

```bash
cd blood-donation-server
```

Install dependencies:

```bash
npm install
```

Create a `.env` file using the environment variable names documented in the backend `.env.example` file.

Start the backend development server using the available development script:

```bash
npm run dev
```

> Check the backend `package.json` for the exact available scripts.

---

## 🔑 Environment Configuration

Both frontend and backend require environment variables.

### Frontend

Configure the following according to the frontend `.env.example`:

- Backend API base URL.
- Better Auth configuration.
- ImageBB API configuration, if required by the implementation.

### Backend

Configure the following according to the backend `.env.example`:

- MongoDB connection string.
- Database name.
- JWT verification configuration.
- Better Auth integration settings.
- Stripe secret key and webhook configuration, if implemented.
- Gemini API key.
- ImageBB configuration, if required.
- Frontend origin for CORS.
- Server environment and port.

**Important:** Never commit `.env`, API keys, database credentials, JWT secrets, or payment secrets to GitHub.

---

## 🚀 Deployment

The application is designed for independent frontend and backend deployment.

| Component | Deployment |
|---|---|
| Frontend | Vercel |
| Backend | Vercel |
| Database | MongoDB Atlas |

### Deployment Checklist

- Configure all required environment variables.
- Connect the frontend and backend repositories to Vercel.
- Configure the production API base URL.
- Set the correct CORS origin.
- Configure Better Auth production URLs.
- Configure JWT verification credentials.
- Configure Stripe and Gemini credentials.
- Verify MongoDB Atlas network access.
- Test authentication and protected API routes.
- Test direct URL access and page refresh behavior.

---

## 🧪 Testing & Verification

Before deploying, verify the following:

- User registration and login.
- Authentication persistence after page refresh.
- JWT verification for protected APIs.
- Role-based access restrictions.
- Blocked user access restrictions.
- Donor search and location filtering.
- Donation request creation and management.
- Donation status updates.
- Funding and payment flow.
- Responsive behavior across devices.
- API error handling and validation.

---

## 🔮 Future Improvements

Potential future enhancements include:

- Real-time donation notifications.
- Advanced donor availability management.
- Donation activity analytics.
- Enhanced donation history and reporting.
- Additional accessibility improvements.

---

## 👨‍💻 Author

**Rijon Chandra Swarnaker**

Computer Science Student | MERN stack developer

- GitHub: [@rijon-swarnaker](https://github.com/rijon-swarnaker)
- Portfolio: [Personal Portfolio](https://rijon-swarnaker.vercel.app/)
- Email: rijonswarnaker@gmail.com

---

## ❤️ Support the Project

If you find Vena useful, consider giving this repository a ⭐ on GitHub.

Your support helps encourage the development of technology that can make blood donation easier and more accessible.

**Vena – Connecting Donors, Saving Lives. 🩸**
