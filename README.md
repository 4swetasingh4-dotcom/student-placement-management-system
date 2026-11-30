# CampusHire — Student Placement Management System

A full-stack **Student Placement Management System** built to streamline college campus recruitment workflows—managing student profiles, recruiting companies, job opportunities, eligibility matching, and end-to-end placement applications.

---

## Tech Stack

- **Frontend:** React.js (Vite, React Router), JavaScript (ES6+), HTML5, CSS3 (Responsive Grid/Flexbox Design System)
- **Backend:** Node.js, Express.js, REST APIs, JWT Authentication (`jsonwebtoken`), Password Hashing (`bcryptjs`)
- **Database:** MySQL 8+ (`mysql2` connection pool & transactions)
- **API Testing:** Postman Collection + Environment (`postman/`) & automated Node test suite (`server/tests/api.test.js`)
- **Version Control:** Git

---

## Key Features

- **Role-Based Portals:**
  - **Placement Officer (Admin):** Dashboard analytics, full CRUD on Students, Companies, Job Opportunities, and Placement Applications, plus interview scheduling and offer CTC tracking.
  - **Student Portal:** Self-service profile & resume management, real-time job eligibility evaluation (CGPA, backlogs, department), one-click job application, and application status tracking/withdrawal.
- **Automatic Eligibility & Placement Sync:**
  - Server-side eligibility checks prevent ineligible or duplicate applications.
  - Marking an application as `Selected` transactionally updates the student's `placement_status` to `Placed` in MySQL.
- **Responsive UI:** Works seamlessly across desktop, tablet, and mobile viewports with a collapsible navigation drawer.

---

## Project Structure

```text
student placement/
├── database/
│   ├── schema.sql          # MySQL tables, foreign keys, constraints, indexes
│   └── seed.sql            # Sample students, companies, jobs, applications
├── postman/
│   ├── Student_Placement_Management_System.postman_collection.json
│   └── Local.postman_environment.json
├── server/
│   ├── .env.example
│   ├── scripts/initDb.js   # Initializes MySQL schema & seed data with bcrypt hashes
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   └── server.js
│   └── tests/api.test.js
├── client/
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/api.js
│       └── styles/
└── package.json
```

---

## Setup & Running Locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure MySQL
Ensure MySQL Server is running locally, then copy `server/.env.example` to `server/.env` (a default `server/.env` is included) and update your MySQL credentials:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=student_placement_db
```

Initialize the database schema and seed data:
```bash
npm run db:init
```
*(Alternatively, run `database/schema.sql` and `database/seed.sql` in MySQL Workbench or the `mysql` CLI.)*

### 3. Run Backend & Frontend Together
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000
- **Health Check:** http://localhost:5000/api/health

### Demo Credentials
- **Admin (TPO):** `admin@college.edu` / `Admin@123`
- **Student:** `aarav.patel@college.edu` / `Student@123`

---

## REST API Reference

| Resource | Endpoints | Access |
| --- | --- | --- |
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/login`, `POST /api/auth/register`, `GET /api/auth/me` | Public / Authenticated |
| Dashboard | `GET /api/dashboard/stats` | Authenticated |
| Students | `GET/POST /api/students`, `GET/PUT/DELETE /api/students/:id` | Admin (Student can read/update own profile) |
| Companies | `GET/POST /api/companies`, `GET/PUT/DELETE /api/companies/:id` | Read: All · Write: Admin |
| Jobs | `GET/POST /api/jobs`, `GET/PUT/DELETE /api/jobs/:id` | Read: All · Write: Admin |
| Applications | `GET/POST /api/applications`, `GET/PUT/DELETE /api/applications/:id` | Admin: All · Student: Own |

---

## Testing

### Automated Backend API Tests
```bash
npm test
```

### Postman Testing
1. Open Postman and import `postman/Student_Placement_Management_System.postman_collection.json`.
2. Import `postman/Local.postman_environment.json` and select **Student Placement - Local**.
3. Run **Auth -> Login (Admin / TPO)** — the test script automatically saves the JWT `token` for all subsequent requests.

### Production Frontend Build
```bash
npm run build
```
