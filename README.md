# IT Help Desk Ticketing System

## Project overview

The IT Help Desk Ticketing System is a web-based internal IT support and ticket management application. Employees can report technical issues, technicians can manage and resolve support requests, and administrators can manage accounts and monitor system operations.

The application brings support requests, ticket communication, status and resolution tracking, notifications, and administrative oversight into one system.

## Key features

### End User

- Sign in to an employee account.
- Submit support tickets with a category, issue summary, and description.
- Attach supported files to a ticket.
- View and track personal tickets and their statuses.
- Exchange public replies with the assigned technician.
- Receive in-app notifications.
- Reopen a resolved ticket when the issue has not been fixed, with a reason.

### Technician

- View the ticket queue and assigned work.
- Triage and prioritize requests, assign tickets, and return eligible tickets to the queue.
- Update ticket status and monitor urgent tickets.
- Add internal troubleshooting notes and public replies to requesters.
- Upload proof-of-resolution images.
- Search and filter tickets, and receive in-app notifications.

### Administrator

- Create and manage user accounts, activate or deactivate accounts, and reset temporary passwords.
- Monitor tickets and view ticket reports. Ticket monitoring is read-only for administrators.
- Export ticket reports as CSV or open the browser print dialog, which can print or save a report as PDF.
- Review system and audit logs.
- Review overdue unassigned tickets and send reminders to technicians.

### System automation

- Automatically close resolved tickets after a configurable number of days.
- Use a configurable overdue threshold when administrators review and send ticket reminders. Reminder sending is administrator-triggered, not a scheduled automatic job.
- Send supported email notifications when SMTP is enabled.

## Technology stack

**Frontend:** React 19, Vite 8, Material UI, Emotion, CSS, and locally hosted Manrope typography.

**Backend:** Node.js, Express 5, MySQL2, JSON Web Token, bcrypt, Multer, Nodemailer, and dotenv.

**Database:** MySQL.

The dependency manifests and lock files in the frontend and backend directories are the source of the exact package versions.

## System architecture

```text
React frontend  →  Express REST API  →  MySQL database
```

- The React frontend provides the user interface and role-specific views.
- The Express backend handles authentication, authorization, request validation, ticket operations, notifications, and database access.
- MySQL stores application records.
- Uploaded files are stored locally by the backend attachment routes in `helpdesk-backend/uploads/`. This runtime directory is excluded from version control.
- Nodemailer uses SMTP for supported email delivery when it is enabled and configured.

## Project structure

```text
.
├── .env.example
├── package.json
├── package-lock.json
├── vite.config.js
├── public/
│   ├── fonts/
│   └── images/
├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── context/
│   ├── theme/
│   ├── constants/
│   └── utils/
└── helpdesk-backend/
    ├── .env.example
    ├── package.json
    ├── package-lock.json
    ├── server.js
    ├── seed.js
    ├── config/
    ├── middleware/
    ├── routes/
    └── utils/
```

The local `.env` files, uploaded attachments, ticket exports, proof images, and application logs are not repository contents.

## Prerequisites

- Git.
- Node.js 22.12 or later. The installed Vite version supports Node.js `^20.19.0` or `>=22.12.0`; Node.js 22.12+ is recommended.
- npm.
- MySQL Server and a configured MySQL database containing the tables required by the application.
- SMTP credentials only if email notifications are needed.

XAMPP is not required; the backend connects to a standard MySQL server using the configured host and credentials.

## Installation

Clone the repository using its actual GitHub URL. Replace the placeholder below with that URL and use the resulting repository directory name:

```powershell
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <repository-directory>
npm ci
cd helpdesk-backend
npm ci
```

Both the root frontend and `helpdesk-backend/` have `package.json` and lock files. `npm ci` installs the dependencies recorded in each lock file.

## Environment configuration

Create the backend environment file from its sanitized template. Run this from the backend directory:

```powershell
Copy-Item .env.example .env
```

Set values for your own development environment. Do not commit `.env` or place credentials in frontend variables.

| Group | Variables | Purpose |
| --- | --- | --- |
| Server | `PORT`, `APP_URL` | Backend listening port and application URL included in supported notification messages. The backend defaults to port `5000`. |
| Database | `DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | MySQL connection settings. |
| Authentication | `JWT_SECRET` | Secret used to sign and verify authentication tokens. Supply a unique, strong value. |
| Initial administrator | `INITIAL_ADMIN_NAME`, `INITIAL_ADMIN_USERNAME`, `INITIAL_ADMIN_EMPLOYEE_ID`, `INITIAL_ADMIN_PASSWORD` | Values used only by `seed.js` when creating the initial administrator in a fresh database. |
| Email | `MAIL_ENABLED`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` | SMTP transport and sender configuration. Set `MAIL_ENABLED=false` to disable email delivery. |
| Ticket timing | `UNASSIGN_LIMIT_HOURS`, `REMIND_AFTER_HOURS`, `AUTO_CLOSE_AFTER_DAYS` | Unassignment window, overdue reminder threshold, and resolved-ticket auto-close period. Defaults in the current code are 24 hours, 24 hours, and 3 days respectively. |

The frontend uses relative `/api` requests by default. Vite proxies these requests to `http://localhost:5000`. The optional `VITE_API_BASE_URL` variable can point the frontend at a different **public API URL**; it is embedded in the client build and must never contain a secret.

## Database setup

No database schema or migration files are included in this repository. Before running the application, configure a MySQL database with a schema compatible with the tables and columns used by the backend. The `seed.js` script creates an administrator record in an already configured database; it does not create the database or its tables.

## Initial administrator setup

This step is needed only for a fresh installation that has no administrator account. First configure the database and all four `INITIAL_ADMIN_*` values in the ignored backend `.env`. Then, from `helpdesk-backend/`, run:

```powershell
node seed.js
```

The script validates the required values before hashing the password or inserting the administrator. Do not run it unnecessarily against a database that already has the intended administrator; it is an insert-only bootstrap script and does not update an existing account. No default login credentials are published here.

## Running the application

Use two PowerShell terminal sessions.

**Terminal 1 — backend**, starting from the project root:

```powershell
cd helpdesk-backend
node server.js
```

The default backend URL is `http://localhost:5000`. The root endpoint displays a message confirming that the Help Desk API is running.

**Terminal 2 — frontend**, starting from the project root:

```powershell
npm run dev
```

The default frontend URL is `http://localhost:5173`.

- Employee login: `http://localhost:5173/login`
- Staff login: `http://localhost:5173/staff/login`

Administrators and technicians use the staff login page. After login, the application routes them to the dashboard for their assigned role.

## Local network access

The Vite development configuration uses `host: true` and proxies `/api` requests to the backend on the host computer. Other devices on the same local network may open the frontend using the host computer’s LAN IP address and port `5173`, provided the network and firewall already permit the connection. Keep the database server private; do not expose it directly to other devices.

The Vite development server is intended for development or controlled local testing, not as a hardened production deployment.

## Frontend build

From the project root:

```powershell
npm run build
npm run preview
```

`npm run build` generates the frontend build in `dist/`. `npm run preview` serves that build for local inspection. Vite preview is not a production hosting solution.

## Security and privacy

- User passwords are hashed with bcrypt before storage. Authentication uses signed JWTs, and backend middleware checks the account’s current active status and role against the database.
- Role-protected backend routes restrict account management, reports, reminders, and ticket operations. Administrator ticket access is read-only.
- Public replies and internal technician notes are stored separately; internal notes are not returned to end users.
- Attachment routes check ticket access and role permissions for upload, proof upload, download, and deletion.
- Administrative and ticket activity is recorded through the audit logging utility.
- SMTP email is disabled unless `MAIL_ENABLED=true` and the required settings are configured.
- Environment files, uploaded files, local ticket exports, proof images, logs, and sensitive maintenance utilities are excluded from Git. The sanitized `.env.example` files contain placeholders only.

These controls describe the current implementation and are not a claim that the application has undergone a security assessment or is ready for public production deployment.

## Known limitations

- A compatible MySQL schema is required, but this repository does not include schema or migration files.
- Email delivery requires valid SMTP configuration.
- Uploads are stored locally and are not included in the repository; the application does not configure remote object storage.
- The repository contains a development server configuration, not a production deployment setup.
- Reminder thresholds are configurable, but reminder sending is initiated by an administrator rather than run as a scheduled job.
- The backend package's `test` script is a placeholder, not an implemented test suite.
