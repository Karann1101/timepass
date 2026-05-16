---
stitch-project-id: 5268788976173087118
---

# Project Vision & Constitution

> **AGENT INSTRUCTION:** Read this file before every iteration. It serves as the project's "Long-Term Memory." If `next-prompt.md` is empty, pick the highest priority item from Section 5 OR align the next screen with the React app roadmap in Section 4.

## 1. Core Identity

* **Project Name:** Training and Reporting System with Integrated LMS
* **Stitch Project ID:** `5268788976173087118`
* **Stitch Project Title:** Remix of Duplicate of Employee Training
* **Mission:** End-to-end employee training—course authoring, scheduling, delivery, evaluation, compliance reporting, and role-based access for admins, trainers, and trainees.
* **Target Audience:** LMS administrators, corporate trainers, and employees (trainees)
* **Voice:** Professional, clear, operational—enterprise HR/L&D software

## 2. Visual Language

*Reference `.stitch/DESIGN.md` when prompting Stitch.*

* **The "Vibe" (Adjectives):**
    * *Primary:* Professional
    * *Secondary:* Data-driven
    * *Tertiary:* Trustworthy

## 3. Architecture & File Structure

* **Frontend (implemented):** `frontend/src/` — React + Vite + Tailwind + Redux
* **Backend:** `backend/` — FastAPI, PostgreSQL, Alembic
* **Stitch assets:** `.stitch/designs/` — downloaded HTML/screenshots from Stitch
* **Stitch metadata:** `.stitch/metadata.json` — project ID and screen map for MCP tools
* **Integration goal:** Use Stitch screens as UI reference when building React pages under `frontend/src/pages/`

## 4. Live Sitemap (Current State)

### React app (implemented)

* [x] `/login` — LoginPage
* [x] `/dashboard` — DashboardPage
* [x] `/profile` — ProfilePage
* [x] `/admin/users` — UsersPage (admin only)

### Stitch design inventory (reference — not yet in React)

* [ ] `sign-up-first-time-user-registration` — Sign Up (First-Time User Registration)
* [ ] `lms-admin-dashboard` — LMS Admin Dashboard
* [ ] `user-management` — User Management
* [ ] `rbac-management` — RBAC Management
* [ ] `master-data-management` — Master Data Management
* [ ] `course-builder` — Course Builder
* [ ] `course-catalogue` — Course Catalogue
* [ ] `content-upload-management-hub` — Content Upload & Management Hub
* [ ] `question-bank-management` — Question Bank Management
* [ ] `question-bank-creator` — Question Bank Creator
* [ ] `trainer-dashboard` — Trainer Dashboard (mobile)
* [ ] `trainer-classroom-training-session` — Trainer Classroom Training Session
* [ ] `trainer-virtual-training-scheduler` — Trainer Virtual Training Scheduler
* [ ] `trainer-training-schedule-calendar` — Trainer Training Schedule Calendar
* [ ] `trainee-mobile-dashboard` — Trainee Mobile Dashboard
* [ ] `trainee-my-courses-list` — Trainee My Courses List
* [ ] `trainee-course-learning-path` — Trainee Course Learning Path
* [ ] `trainee-quiz` — Trainee Quiz
* [ ] `site-compliance-gap-analysis` — Site Compliance & Gap Analysis
* [ ] `employee-training-history` — Employee Training History
* [ ] `training-evaluation-form` — Training Evaluation Form

> Full screen list (53 screens) is in `.stitch/metadata.json` under `screens`.

## 5. The Roadmap (Backlog)

### High Priority

- [ ] Align `DashboardPage` with `lms-admin-dashboard` Stitch design
- [ ] Implement registration flow from `sign-up-first-time-user-registration`
- [ ] Expand admin user management UI to match `user-management` screen

### Medium Priority

- [ ] Course builder and catalogue modules (`course-builder`, `course-catalogue`)
- [ ] Trainer schedule and session flows
- [ ] Trainee mobile learning path and quiz flows

### Low Priority

- [ ] Compliance and gap analysis reporting
- [ ] Communication hubs (trainer/trainee)

## 6. Creative Freedom Guidelines

1. **Stay On-Brand:** Match dark LMS theme in `.stitch/DESIGN.md`
2. **Enhance the Core:** Every new page should support training delivery or reporting
3. **Naming Convention:** React routes use kebab-case paths; Stitch slugs map via `metadata.json`

### Ideas to Explore

- [ ] `frontend/src/pages/admin/AdminDashboardPage.tsx` — port from `lms-admin-dashboard`
- [ ] Role-specific layouts (admin sidebar vs trainee mobile shell)
- [ ] Shared component library extracted from recurring Stitch patterns (cards, tables, sidebar)

## 7. Rules of Engagement

1. Do not recreate pages already checked in Section 4 (React)
2. Always update `next-prompt.md` before completing a Stitch iteration
3. Use `projectId` **5268788976173087118** for all Stitch MCP calls
4. Download designs to `.stitch/designs/{slug}.html` and `.png` before porting to React
