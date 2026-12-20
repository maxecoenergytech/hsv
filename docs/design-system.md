# Aranya ERP — UI Design System

## 🎨 Design Foundations

### Color System
- **Primary Brand**: Deep Hospitality Green `#1B4332` (hover `#143326`, focus `#6EE7B7` in dark mode)
- **Neutral Surface (Light)**: `#FAF8F5` (canvas), `#FFFFFF` (elevated card), `#E5E0D8` (border), `#1C1F1D` (text), `#6B726E` (muted)
- **Neutral Surface (Dark)**: `#111513` (canvas), `#181D1A` (elevated card), `#262D29` (border), `#F2F0EC` (text), `#9CA39F` (muted)
- **Semantic**: Success `#10B981`, Warning `#F59E0B`, Error `#EF4444`, Info `#3B82F6`
- **Accessibility**: 4.5:1+ contrast ratio for normal text and 3:1+ for large text (WCAG AA).

### Typography System
- **Headings**: `font-serif` (`Playfair Display` / Georgia fallback)
- **Body & UI**: `font-sans` (`Plus Jakarta Sans` / system sans)
- **Tabular / Codes**: `font-mono` for INR (`₹`) amounts, GSTINs, and sequential document numbers
- **Scale**: `12px` (`xs`) → `14px` (`sm`) → `16px` (`base`) → `20px` (`xl`) → `24px` (`2xl`) → `30px` (`3xl`)

### Spacing & Elevation
- **Base Unit**: `4px` (`--space-1: 0.25rem` through `--space-16: 4rem`)
- **Borders & Shadows**: `rounded-xl` (`12px`) cards with `1px` `#E5E0D8` border and `shadow-sm`

---

## 🧱 Component Library (`apps/web`)
- **Navigation**: `ErpShell` (`256px` fixed desktop sidebar, collapsible mobile top bar, `Ctrl+K` / `⌘K` Quick Jump command palette, `Escape` to close).
- **Buttons & Inputs**: `44px` minimum touch targets on POS/KDS/Housekeeping, explicit `htmlFor`/`id` labels, and `disabled` states.
- **Data Display**: KPI summary cards, status pills (`AVAILABLE`, `OCCUPIED`, `DIRTY`, `CLEANING`, `OUT_OF_ORDER`), and responsive data tables.

---

## 📱 Responsive Design & ♿ WCAG AA Accessibility
- **Mobile (`320px–639px`)**: Phone-friendly Housekeeping board (`/hospitality/housekeeping`) with single-tap `Mark Clean`.
- **Tablet (`640px–1023px`)**: Tablet-first Restaurant POS (`/hospitality/pos`) and KDS (`/hospitality/kds`).
- **Desktop (`1024px+`)**: Full multi-column ERP workspace (`/`, `/accounting`, `/hospitality/reservations`, `/reports`).
- **Keyboard & Focus**: Global `:focus-visible` 2px outline in `apps/web/src/app/globals.css`, `aria-hidden="true"` on decorative icons, and full keyboard navigation.
