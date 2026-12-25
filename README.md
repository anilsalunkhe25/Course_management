# Course Management System

A web-based application to manage courses, modules, staff assignments, schedules, daily teaching logs, approvals, and reports.

## Tech Stack

- **Frontend:** React (setup to be finalized)
- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **Authentication:** JWT, bcryptjs
- **API Testing:** Postman

## Project Structure

```text
course-management/
│
├── backend/
│   ├── config/          # Database configuration
│   ├── controllers/     # Business logic
│   ├── routes/          # API routes
│   ├── middleware/      # Authentication & authorization
│   ├── server.js        # Express server
│   ├── .env             # Environment variables
│   └── package.json
│
├── frontend/            # React application
├── database/
│   └── course_management.sql
└── README.md
```

## Installation & Setup

### 1. Clone the repository

```bash
git clone <repository-url>
cd course-management
```

### 2. Setup the database

- Open MySQL Workbench or MySQL CLI.
- Execute the SQL file located at `database/course_management.sql`.
- Ensure the database `course_management` is created successfully.

### 3. Setup the backend

```bash
cd backend
npm install
```

### 4. Configure environment variables

Create a `.env` file inside the `backend` folder:

```env
PORT=5000

DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=course_management

JWT_SECRET=your_secret_key
```

Replace the database credentials with your local MySQL configuration.

### 5. Run the backend

```bash
npm run dev
```

Server runs at:

`http://localhost:5000`

## API Endpoints

**Base URL:** `http://localhost:5000/api/v1`

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Check server status |
| GET | `/database` | Check MySQL connection |


