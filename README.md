# EVENTORA — Event Discovery, Booking & Management Platform

A production-style MERN stack platform for discovering events, managing ticket inventory, booking reserved or general admission seats, and verifying digital QR tickets.

## Folder Structure

- `frontend/` — React + Vite + Tailwind CSS + React Router + Axios + Context API + Lucide Icons
- `backend/` — Node.js + Express.js + MongoDB/Mongoose + JWT + bcryptjs + Helmet + Rate Limiting

## Prerequisites

- Node.js (v18+ recommended)
- MongoDB running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI)

## Setup & Installation

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Update .env if needed (defaults to mongodb://127.0.0.1:27017/eventora)
npm run seed
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

- Frontend runs on `http://localhost:5173`
- Backend API runs on `http://localhost:5000`

## Demo Accounts (from `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **ADMIN** | `admin@eventora.com` | `Admin@123` |
| **ORGANIZER** | `organizer@eventora.com` | `Organizer@123` |
| **USER** | `user@eventora.com` | `User@123` |
