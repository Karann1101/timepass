# Module 9: Content & Learning Management Hub

## 1. Architectural Overview

This project is the **Module 9 (Content & Learning Management Hub)** prototype, designed as a comprehensive, production-ready Learning Management System. 

The architecture leverages a modern split-stack design:
* **Frontend**: React powered by Vite for a lightning-fast, high-fidelity user interface.
* **Backend**: FastAPI providing robust, high-performance API endpoints.
* **Database & ORM**: PostgreSQL managed via SQLAlchemy ORM, with database schema migrations tracked and deployed safely using Alembic.

**Workflow & Security**:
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

## 4. Server Setup Pipeline

To initialize the backend environment, execute the following step-by-step pipeline in your shell:

```bash
# Navigate to the server directory (or root, depending on where your requirements are tracked)
cd server

# Create an isolated Python virtual environment
python3 -m venv .venv

# Activate the virtual environment
# On macOS/Linux:
source .venv/bin/activate
# On Windows:
# .venv\Scripts\activate

# Install all backend dependencies
pip install -r requirements.txt

# Copy the example environment configuration
cp .env.example .env
```

**Required `.env` Variables**:
Ensure the following variables are defined in your newly created `.env` file:
```env
DATABASE_URL=postgresql+psycopg2://<username>:<password>@localhost:5432/lms_prototype_db
JWT_SECRET_KEY=your_super_secret_key_here
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
```

---

## 5. Migration Deployment Engine

We use Alembic to manage all database schema evolutions. To construct all the necessary tables (such as `ContentRepository`, `User`, `Site`, `TraineeContentProgress`) in your newly created database without manual SQL intervention, return to the project root and execute the migration catch-up script:

```bash
PYTHONPATH=. alembic upgrade head
```

This command automatically populates the system tables matching the most current architectural blueprints.

---

## 6. Execution Scripts

To run the application locally, you will need two separate terminal windows.

**Terminal 1 (Backend Server)**:
From the project root (with your virtual environment active), start the FastAPI engine:
```bash
PYTHONPATH=. uvicorn server.main:app --reload --port 8000
```

**Terminal 2 (Frontend Client)**:
From the project root, install Node dependencies and boot the Vite development server:
```bash
npm install
npm run dev
```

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

## 8. Team Git Flow & Commit Rules

1. **Security**: **NEVER** push `.env` files or hardcoded secret keys upstream to the repository. They are ignored by default via `.gitignore`.
2. **Schema Evolution**: When modifying, adding, or deleting Python tracking model rows (e.g., adding a new column to the `User` class in `server/models/user.py`), you must enforce the automatic schema evolution sequence. Run the following command from the project root to generate the migration file, review it, and then commit it to version control:

```bash
PYTHONPATH=. alembic revision --autogenerate -m "description_of_your_model_changes"
```

After generation, immediately apply the changes locally via `PYTHONPATH=. alembic upgrade head`.
