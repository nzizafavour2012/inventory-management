# Garage Service Inventory Management

This workspace contains a full-stack inventory management application with:

- `backend-project`: Node.js + Express backend with MySQL integration and session-based login.
- `front-end`: React + Vite frontend styled with Tailwind CSS.

## Setup

1. Copy backend `.env.example` to `.env` in `backend-project` and update values:
   - `DB_HOST`
   - `DB_USER`
   - `DB_PASSWORD`
   - `DB_NAME`
   - `SESSION_SECRET`

2. Create the MySQL database:
   - Run `backend-project/db-init.sql` in MySQL or phpMyAdmin.

3. Install dependencies:
   - `cd backend-project && npm install`
   - `cd ../front-end && npm install`

4. Run the backend server:
   - `cd backend-project && npm run dev`

5. Run the frontend app:
   - `cd front-end && npm run dev`

## Features

- User registration and login with sessions.
- Record purchased spare parts.
- Manage stock-in and stock-out operations.
- Daily and monthly stock reports.
- React frontend communicates with backend via Axios.
