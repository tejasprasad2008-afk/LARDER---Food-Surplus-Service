# Accessibility Checklist & Verification (WCAG 2.2 AA)

## Automated Checks

- **Component-level (`jest-axe`):** Run on every `npm test` across `App.test.jsx`, `AuthPage.test.jsx`, `BusinessDashboard.test.jsx`, `CustomerFlow.test.jsx`, and `LegalPages.test.jsx` — **0 violations**.
- **E2E (`@axe-core/playwright`):** Configured in `e2e/marketplace.spec.js` at mobile (`390x844`) and desktop (`1280x800`) viewports.

## Manual Keyboard & Screen-Reader Checklist

- [x] **Document language & landmarks:** `<html lang="en">`, skip link (`#main-content`), `<header>`, `<nav aria-label="...">`, `<main>`, `<footer>`.
- [x] **Labels & errors:** Every `<Input>` and `<Select>` has an explicit `<label htmlFor>`, `aria-invalid`, and `aria-describedby` pointing to `role="alert"` error text.
- [x] **Modals & focus:** `Modal.jsx` sets `role="dialog"`, `aria-modal="true"`, focuses on open, closes on `Escape`, and restores focus to the trigger element.
- [x] **Map alternative:** `BrowsePage.jsx` and `MapView.jsx` always provide a full distance-sorted list alternative.
- [x] **Countdown announcements:** `CountdownChip.jsx` hides second-by-second ticks (`aria-hidden="true"`) and announces only at `60`, `30`, `15`, `5` minutes and `ended` via `aria-live="polite"`.
- [x] **No colour-only meaning:** Diet badges (`Veg` / `Egg` / `Non-Veg`) and freshness badges (`Fresh` / `Eat soon` / `Last call`) always pair text/icons with colour.
- [x] **QR code pairing:** `MyReservationsPage.jsx` always pairs the QR `<img alt="...">` with the 6-character text pickup code.
- [x] **Contrast, touch targets & motion:** `tokens.css` defines >= 4.5:1 contrast, `--touch-min: 44px`, `prefers-color-scheme: dark`, and `prefers-reduced-motion: reduce`.
