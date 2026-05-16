---
page: lms-admin-dashboard
---
Port the LMS Admin Dashboard design into the React app, matching the existing auth shell and routing.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first (1280px)
- Theme: Dark, professional enterprise LMS
- Background: Deep Navy (`#0a1118`) with Slate Panel cards (`#0f1923`)
- Primary Accent: Corporate Blue (`#0056b2`) for CTAs and active states
- Text Primary: Cloud White (`#f5f7f8`); Secondary: Muted Steel (`#2e4b6b`)
- Font: Manrope, sans-serif
- Roundness: 8px on buttons and cards
- Layout: Left sidebar navigation, KPI cards, operational tables

**Page Structure:**
1. **Sidebar:** Logo, nav groups (Dashboard, Courses, Users, Reports, Settings)
2. **Top bar:** Search, notifications, profile menu
3. **Main:** KPI stat cards, recent activity table, quick links to training history
4. **Footer area:** Optional compliance snapshot or system status

**Reference:** Stitch screen `lms-admin-dashboard` (id: `94ff5d32b972473fa9503ab084c135c2`)
