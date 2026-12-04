# IT Help Desk Ticketing System

## Project overview

The IT Help Desk Ticketing System is an internal technical support application for a school's authorized personnel. End Users can report technical concerns, and the school's IT department can receive, organize, assign, monitor, and resolve those requests.

The system supports:

- Hardware problems
- Software issues
- Network and Wi-Fi connectivity
- Printer and peripheral problems
- Other IT-related technical concerns

This system is for technical support requests only. It is not a general school complaint system, an academic concern system, or a tool for enrollment, grading, or student information management.

## System features

### End User

- Submit IT support tickets and select a technical issue category.
- Provide an issue summary and description.
- Upload supported attachments to a ticket.
- Monitor personal ticket statuses and communicate with technicians through public replies.
- Receive in-app notifications.
- Reopen a resolved or closed ticket when the issue remains unresolved, with a reason.

### Technician

- View incoming tickets and tickets assigned to them.
- Take tickets from the queue and manage assigned work.
- Set ticket priorities and update ticket statuses.
- Add internal troubleshooting notes and communicate with requesters through public replies.
- Upload proof-of-resolution images.
- Search and filter tickets.

### Administrator

- Create and manage user accounts, activate or deactivate accounts, and reset temporary passwords.
- Monitor tickets through read-only access.
- View reports and export ticket reports as CSV or use the browser print dialog to print or save them as PDF.
- Review audit logs.
- Review overdue unassigned tickets and initiate reminders to active technicians.

### System automation

- Automatically close resolved tickets after a configurable period.
- Provide in-app notifications for supported ticket events.
- Send supported email notifications when SMTP is enabled and configured.
- Use configurable thresholds for overdue tickets. Administrators initiate reminder sending; it is not a scheduled automatic job.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, Vite 8, Material UI, Emotion, CSS, and locally hosted Manrope typography |
| Backend | Node.js, Express 5, MySQL2, JSON Web Token, bcrypt, Multer, Nodemailer, and dotenv |
| Database | MySQL-compatible database supported by the existing MySQL2 connection |

XAMPP is the recommended local database environment for the school's handover. The dependency manifests and lock files in the frontend and backend directories contain the package version details.

## System architecture

```text
React frontend  ->  Express REST API  ->  MySQL database
```

- **React frontend:** Displays the user interface and role-specific views. It sends API requests to the backend.
- **Express backend:** Handles authentication, role-based authorization, request validation, ticket operations, notifications, and database access.
- **MySQL database:** Stores application records. The database schema must be compatible with the tables and columns used by the backend.

## Project structure

```text
.
|-- .env.example
|-- package.json
|-- package-lock.json
|-- vite.config.js
|-- public/
|   |-- fonts/
|   `-- images/
|-- database/
|   `-- it_helpdesk.sql
|-- src/
|   |-- components/
|   |-- pages/
|   |-- services/
|   |-- context/
|   |-- theme/
|   |-- constants/
|   `-- utils/
`-- helpdesk-backend/
    |-- .env.example
    |-- package.json
    |-- package-lock.json
    |-- server.js
    |-- seed.js
    |-- config/
    |-- middleware/
    |-- routes/
    `-- utils/
```

The actual `.env` files, uploaded attachments, real ticket exports, and private logs are local/runtime data, not files to publish with the repository. The repository includes `database/it_helpdesk.sql`, a verified schema-only export with the six table definitions required by the application: `users`, `tickets`, `attachments`, `comments`, `notifications`, and `audit_logs`. It contains table structures only; it does not contain actual user accounts, tickets, comments, notifications, audit records, or password hashes. Create the initial administrator separately using `helpdesk-backend/seed.js` after the schema and backend configuration are ready.

## Prerequisites

- A Windows computer.
- Git.
- Node.js 22.12 or later and npm. The current Vite version supports Node.js `^20.19.0` or `>=22.12.0`; Node.js 22.12+ is recommended.
- XAMPP and a compatible MySQL/MariaDB database.
- SMTP credentials, if email notifications are required.

XAMPP provides the local database service and phpMyAdmin interface. Start Apache to access phpMyAdmin from a local browser. The Node.js backend connects directly to the database; Apache is not used for that database connection.

## Installation

Complete the setup in this order: start XAMPP MySQL, create an empty database, import the schema, configure the backend `.env`, install dependencies, create the initial administrator, then start the backend and frontend.

### 1. Clone the repository

Replace the URL and directory placeholder with the school's repository URL and the directory created by Git:

```powershell
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <repository-directory>
```

### 2. Start XAMPP MySQL and create an empty database

1. Open the XAMPP Control Panel and start **MySQL**. Start **Apache** as well so phpMyAdmin is available.
2. Open `http://localhost/phpmyadmin` in a browser.
3. Select **New** in the left panel (or open the **Databases** tab).
4. Enter a database name chosen by the school administrator and create the database. Do not create tables manually; the import step creates them.

### 3. Import the schema

1. In phpMyAdmin, select the newly created empty database in the left panel.
2. Open its **Import** tab.
3. Choose the project file `database/it_helpdesk.sql` from the repository on the computer.
4. Keep the detected SQL format and click **Import** (or **Go**, depending on the phpMyAdmin version).
5. Confirm that phpMyAdmin reports a successful import and that these six tables appear: `users`, `tickets`, `attachments`, `comments`, `notifications`, and `audit_logs`.

The SQL file contains table structures only, including the schema definitions, indexes, and foreign key relationships. It contains no actual user accounts, tickets, comments, notifications, audit records, or password hashes. It does not create an administrator account.

### 4. Configure the backend `.env`

Create the backend `.env` file from the example. Run this from the backend directory:

```powershell
Copy-Item .env.example .env
```

Edit `helpdesk-backend/.env` and set `DB_HOST`, `DB_USER`, and `DB_PASSWORD` to match the local MySQL/MariaDB configuration. Set `DB_NAME` to the exact database name created in phpMyAdmin. The backend connects to the database named by `DB_NAME`; it does not create the database. Set a unique `JWT_SECRET`, and configure the initial administrator variables before running the seed script. Do not publish actual credentials or passwords.

| Group | Variables | Purpose |
| --- | --- | --- |
| Server | `PORT`, `APP_URL` | Backend port and application URL used in supported notifications. The backend defaults to port `5000`. |
| Database | `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Host, username, password, and database name for the MySQL2 connection. |
| Authentication | `JWT_SECRET` | Secret used to sign authentication tokens. Set a unique, strong value. |
| Initial administrator | `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMPLOYEE_ID`, `INITIAL_ADMIN_PASSWORD` | Values used by `seed.js` when creating an initial administrator. |
| Email | `MAIL_ENABLED`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | Optional SMTP delivery settings. Email is disabled unless enabled and configured. |
| Ticket timing | `UNASSIGN_LIMIT_HOURS`, `REMIND_AFTER_HOURS`, `AUTO_CLOSE_AFTER_DAYS` | Ticket unassignment window, overdue reminder threshold, and resolved-ticket auto-close period. The current defaults are 24 hours, 24 hours, and 3 days. |

The root `.env.example` is for optional frontend API configuration. By default, the frontend uses relative `/api` requests and Vite proxies them to `http://localhost:5000`. `VITE_API_BASE_URL` can override the API URL; frontend variables are embedded in client code and must never contain secrets.

### 5. Install dependencies

From the project root, install frontend dependencies:

```powershell
npm ci
```

Then install backend dependencies:

```powershell
cd helpdesk-backend
npm ci
cd ..
```

Use `npm ci` for both applications because each directory has a dependency lock file.

### 6. Create the initial administrator

The initial administrator account is created separately by the existing `helpdesk-backend/seed.js` script. In `helpdesk-backend/.env`, set all four required values: `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMPLOYEE_ID`, and `INITIAL_ADMIN_PASSWORD`. Run this only for a fresh installation that needs an initial administrator. From the project root, run:

```powershell
cd helpdesk-backend
node seed.js
```

The script validates that the four values are non-empty, hashes the password, and inserts an administrator record into the database selected by `DB_NAME`. It does not create the database or its tables. Do not run it unnecessarily against a database that already has the intended administrator. No actual account credentials are published in this README.

### 7. Start the backend and frontend

Open two PowerShell terminal sessions.

### Backend

In the first terminal, from the project root:

```powershell
cd helpdesk-backend
node server.js
```

The default backend URL is `http://localhost:5000`.

### Frontend

In the second terminal, from the project root:

```powershell
npm run dev
```

The development frontend is available at `http://localhost:5173`. The current source uses one shared login page at `http://localhost:5173/login` for End Users, Technicians, and Administrators. The account's database-assigned role determines the dashboard after authentication. The legacy `/staff/login` path redirects to `/login`.

## Local network access

The Vite configuration uses `host: true` and proxies `/api` requests to the backend on the host computer. Other devices on the same local network may access the frontend using the host computer's LAN IP address and port `5173`, provided the firewall and network permit the connection. Do not expose the database directly to other devices.

The Vite development server is intended for development and controlled local testing, not as a hardened production deployment.

## Security and privacy

- Passwords are hashed with bcrypt before storage. Authentication uses signed JWTs, and backend middleware enforces account activity and role-based access restrictions.
- Accounts can be activated or deactivated by an Administrator.
- Attachment endpoints require authentication and check access to the related ticket and the requested action. Attachments are stored locally in `helpdesk-backend/uploads/`.
- Public replies and internal Technician notes are stored separately. Internal notes are not returned to End Users.
- The application records authentication and ticket activity in audit logs.
- SMTP email is disabled unless `MAIL_ENABLED=true` and the required settings are configured.
- Keep actual `.env` files, credentials, uploaded attachments, real ticket exports, and private logs out of the public repository. The example environment files contain placeholders, not deployment credentials.

These are descriptions of implemented controls, not a claim that the application is fully secure or certified as compliant with the Data Privacy Act.

## School handover and maintenance

After receiving the project, the school's IT personnel are responsible for configuring the local database, managing user accounts, maintaining the frontend and backend, keeping database backups, protecting environment credentials, and managing uploaded attachments. They should also monitor audit logs and review or update the application when needed.

## Known limitations

- The application requires a compatible database schema. The included `database/it_helpdesk.sql` provides the current six-table schema; no migration files are present in the repository.
- Email delivery requires valid SMTP configuration.
- Attachments are stored locally and need to be included in the school's backup and maintenance plan.
- The repository has no production deployment configuration.
- Ticket reminders are administrator-triggered, not scheduled automatically.
- The backend `test` script is a placeholder; it is not an implemented test suite.
