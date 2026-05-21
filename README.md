# Module 9: Content & Learning Management Hub

## 1. Architectural Overview

This project is the **Module 9 (Content & Learning Management Hub)** prototype, designed as a comprehensive, production-ready Learning Management System.

The repository is organized as a **monorepo** with three decoupled workspaces:

```
ROOT/
├── phase1-admin-web/      ← React Admin Dashboard (Vite, port 5173)
├── phase2-mobile-pwa/     ← React Native Expo Mobile App (Metro, port 8081)
├── backend-api/           ← FastAPI Python Backend (Uvicorn, port 8000)
├── .gitignore
└── README.md
```

### Tech Stack

| Layer | Technology |
|-------|-----------|
| **Admin Frontend** | React 19, Vite 6, TailwindCSS 3, React Router 7 |
| **Mobile App** | React Native 0.76, Expo 52, React Navigation 7 |
| **Backend API** | FastAPI, SQLAlchemy 2, Pydantic 2, APScheduler |
| **Database** | PostgreSQL (psycopg2), Alembic migrations |
| **Auth** | Stateless JWT sessions (python-jose), RBAC enforcement |

**Security Model**:
The system enforces strict split workflows. It utilizes stateless **JWT login sessions** stored client-side for authentication. Strict Role-Based Access Control (RBAC) guarantees that administrative controls and the Command Dashboard are locked and inaccessible to general users (Trainees and Trainers), while backend tracking engines seamlessly monitor asset delivery and completion metrics for authorized trainees.

---

## 2. Prerequisites Checklist

Before setting up the project locally, ensure your system meets the following requirements:
- [x] **Python 3.11+**
- [x] **Node.js v18+**
- [x] **PostgreSQL**: An active, local PostgreSQL server database instance running on port 5432.

---

## 3. Database Initialization Commands

First, establish the target database on your local PostgreSQL server. Connect to your `psql` terminal and execute the following command:

```sql
CREATE DATABASE lms_prototype_db;
```

*(Note: Depending on your specific environment, you may also need to configure your database user credentials to match the `.env` settings below).*

---

## 4. Backend Setup (`backend-api/`)

To initialize the backend environment, execute the following step-by-step pipeline in your shell:

```bash
# Navigate to the backend workspace
cd backend-api

# Create an isolated Python virtual environment
python3 -m venv .venv

# Activate the virtual environment
# On macOS/Linux:
source .venv/bin/activate
# On Windows:
# .venv\Scripts\activate

# Install all backend dependencies
pip install -r requirements.txt
```

**Required `.env` Variables**:
Create `backend-api/server/.env` with the following variables:
```env
DATABASE_URL=postgresql+psycopg2://<username>:<password>@localhost:5432/lms_prototype_db
JWT_SECRET_KEY=your_super_secret_key_here
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
```

---

## 5. Migration Deployment Engine

We use Alembic to manage all database schema evolutions. To construct all the necessary tables in your newly created database, run from within the `backend-api/` directory:

```bash
cd backend-api
PYTHONPATH=. alembic upgrade head
```

This command automatically populates the system tables matching the most current architectural blueprints.

---

## 6. Execution Scripts

To run the full application locally, you will need **two terminal windows** (three if also running the mobile app).

**Terminal 1 — Backend API Server** (port 8000):
```bash
cd backend-api
source .venv/bin/activate
PYTHONPATH=. uvicorn server.main:app --reload --port 8000
```

**Terminal 2 — Phase 1 Admin Web** (port 5173):
```bash
cd phase1-admin-web
npm install
npm run dev
```

**Terminal 3 — Phase 2 Mobile App** (port 8081, optional):
```bash
cd phase2-mobile-pwa
npm install
npx expo start
```

### Port Map

| Service | Port | URL |
|---------|------|-----|
| Admin Dashboard | `5173` | http://localhost:5173 |
| Backend API | `8000` | http://localhost:8000/docs |
| Mobile Metro | `8081` | Expo DevTools |

---

## 7. Test Account Credential Matrix

Use the following seeded accounts to validate and interact with the portal's varying access levels.

| Employee ID | Password       | Assigned Role | Access Level |
|-------------|----------------|---------------|--------------|
| EMP-1001    | Admin@123      | `SUPER_ADMIN` | Full System Access |
| EMP-2001    | LMSAdmin@123   | `LMS_ADMIN`   | Admin Dashboard Access |
| EMP-3001    | Trainer@123    | `TRAINER`     | Portal Access Denied |
| EMP-4001    | Trainee@123    | `TRAINEE`     | Portal Access Denied |

**Prototype Evaluation Tool**: 
While the backend rigorously enforces the JWT validation for these roles, the frontend includes a floating visual role-swapper toggle component in the bottom corner of the viewport (visible only in development mode). This allows evaluators to rapidly swap the UI shell state without executing a full logout/login round-trip.

---

## 8. Monorepo Directory Reference

```
phase1-admin-web/
├── src/
│   ├── api/               # Axios client & interceptors
│   ├── components/
│   │   ├── admin/         # Dashboard, UserManagement, RBAC, ContentLibrary, Reports
│   │   ├── auth/          # Login, SignUp, AuthPortalLayout
│   │   └── content/       # ContentUploadModal, ReleasePanel, VersionHistory
│   ├── context/           # AuthContext (JWT + role management)
│   ├── hooks/             # useContent, useRegistration
│   ├── pages/             # Dashboard, ContentLibrary, ContentDetailView
│   ├── types/             # Content type definitions
│   └── utils/             # JWT helpers
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json

backend-api/
├── server/
│   ├── api/v1/            # Route handlers (auth, users, rbac, content_library)
│   ├── core/              # Constants, dependencies, security, scheduler
│   ├── db/                # SQLAlchemy base & session
│   ├── models/            # ORM models
│   ├── schemas/           # Pydantic request/response schemas
│   ├── services/          # Business logic (storage, signed URLs)
│   └── main.py            # FastAPI entrypoint
├── alembic/               # Database migrations
├── uploads/               # File storage (content assets)
└── requirements.txt

phase2-mobile-pwa/
├── App.js                 # React Navigation stack
├── src/
│   ├── screens/           # ContentCatalog, ContentViewer, OfflineContent
│   ├── api/               # Mobile API client
│   └── services/          # Offline queue & storage
└── package.json
```

---

## 9. Team Git Flow & Commit Rules

1. **Security**: **NEVER** push `.env` files or hardcoded secret keys upstream to the repository. They are ignored by default via `.gitignore`.
2. **Schema Evolution**: When modifying Python ORM models, generate a migration from the `backend-api/` directory:

```bash
cd backend-api
PYTHONPATH=. alembic revision --autogenerate -m "description_of_your_model_changes"
```

After generation, immediately apply the changes locally via `PYTHONPATH=. alembic upgrade head`.

3. **Workspace Isolation**: Each workspace (`phase1-admin-web/`, `phase2-mobile-pwa/`, `backend-api/`) is self-contained. Do not create cross-workspace imports or relative path dependencies between them.
