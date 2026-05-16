# Design System: Employee Training LMS
**Project ID:** 5268788976173087118

## 1. Visual Theme & Atmosphere

Professional enterprise LMS with a **dark, data-dense dashboard** aesthetic. The UI feels focused and operational—suited for admins, trainers, and trainees managing courses, schedules, and compliance. Surfaces use deep navy backgrounds with crisp white typography and a confident blue accent for primary actions and active navigation.

## 2. Color Palette & Roles

| Role | Name | Hex | Usage |
|------|------|-----|--------|
| Primary accent | Corporate Blue | `#0056b2` | CTAs, active nav, links, progress highlights |
| Page background | Deep Navy | `#0a1118` | Main app canvas |
| Surface / card | Slate Panel | `#0f1923` | Cards, sidebars, elevated panels |
| Secondary text / borders | Muted Steel | `#2e4b6b` | Labels, dividers, inactive UI |
| Primary text / contrast | Cloud White | `#f5f7f8` | Headings, body on dark surfaces |

**Theme tokens (from Stitch):** Dark mode · Manrope · 8px roundness · custom accent `#0056b2` · saturation level 3

## 3. Typography Rules

- **Font family:** Manrope (sans-serif) for UI and headings
- **Headings:** Bold weight, tight tracking; hierarchy via size (xl–3xl) not color alone
- **Body:** Regular/medium at 14–16px on dark backgrounds
- **Labels / meta:** Uppercase or small caps with `text-slate-400` equivalent for secondary info

## 4. Component Stylings

* **Buttons:** Rounded-lg (8px), primary filled `#0056b2`, ghost/secondary on dark panels
* **Cards:** `#0f1923` background, subtle border (`#2e4b6b`), soft shadow on hover
* **Navigation:** Left sidebar on desktop; icon + label items with active state in primary blue
* **Badges / status:** Pill-shaped; semantic colors (green success, amber warning, red alert)
* **Tables / lists:** Row hover states, compact density for admin views
* **Forms:** Dark inputs on panel backgrounds; clear focus ring in primary blue

## 5. Layout Principles

- **Desktop-first** for admin/trainer workflows (1280px wide screens in Stitch)
- **Mobile companion** layouts (390px) for trainee/trainer field use
- Generous sidebar + main content split; dashboard grids for KPI cards
- Consistent top bar with search, notifications (red dot indicator), and profile

## 6. Design System Notes for Stitch Generation

**Copy this block into every baton prompt:**

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first (1280px); mobile variants at 390px where noted
- Theme: Dark, professional enterprise LMS
- Background: Deep Navy (`#0a1118`) with Slate Panel cards (`#0f1923`)
- Primary Accent: Corporate Blue (`#0056b2`) for CTAs and active states
- Text Primary: Cloud White (`#f5f7f8`); Secondary: Muted Steel (`#2e4b6b`)
- Font: Manrope, sans-serif
- Roundness: 8px (`rounded-lg`) on buttons and cards
- Layout: Left sidebar navigation, dense dashboard grids, operational data tables
