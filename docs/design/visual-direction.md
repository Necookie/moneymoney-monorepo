# Money Money — Visual Direction

**Brand:** `money money.` (lowercase wordmark with a trailing period) · **Tagline:** Know your money before you spend it.

> **Mobile has moved to its own look** (black, white, one accent, Geist). See
> [Mobile](#mobile) below. The tokens and components sections describe the web app, which hasn't
> moved yet. The honesty rules apply to both.

## Philosophy

Premium editorial fintech: minimal, precise, calm, highly readable, financially trustworthy. Think a
well-typeset financial newspaper crossed with a modern spend-management tool — **not** a generic
gradient-heavy "AI dashboard".

## Tokens (source of truth: `packages/design-tokens`)

| Token | Value | Use |
|---|---|---|
| Canvas | `#F4F2F0` | App background |
| Card | `#FFFFFF` | Cards, tables, sheets |
| Ink | `#0C0A08` | Primary text, primary dark buttons |
| Dark surface | `#1A1919` | Sidebar/hero blocks, inverted panels |
| Muted | `#6D6C6B` | Secondary text, labels, axis ticks |
| Border | `#E5E7EB` | 1px hairlines |
| Accent | `#E4F222` | **Sparingly**: primary CTA, active nav item, focus ring, "today" marker |
| Positive / Negative / Warning | `#1F7A4D` / `#B42318` / `#A15C07` | Financial meaning only (never accent) |

Typeface: **Inter** (OFL, free to bundle) with `font-variant-numeric: tabular-nums` on every money value.

## Components

- Flat cards, 1px border, 12–16px radius, no shadow (shadow only for popovers/menus).
- Buttons 6px radius; inputs 10px radius; 4px spacing grid; generous whitespace.
- Strong type hierarchy: small uppercase/letter-spaced section labels in muted; big tabular figures.
- Subtle, functional motion only (120–260ms, no bounce).
- Accessible contrast (WCAG AA), visible focus states, full keyboard navigation on web.

## Financial honesty rules (product requirements — enforce in UI copy and visuals)

1. **Actual vs projected are always visually distinct.** Actual history = solid ink line/area.
   Projection = dashed muted line with a soft band. Label "Actual" and "Projected"; mark "Today".
2. **Never present uncertain income as cash.** Show confidence (Confirmed / Likely / Uncertain) as
   small chips; uncertain amounts are muted and excluded from "Safe to spend".
3. Planned items never change the "Actual balance" figure. Copy: "Planned — affects projections only".
4. Transfers between own accounts are never shown as income or spending.
5. Money formatting: `₱1,234.50` via `formatMoney` from `@mm/finance-engine`; parse user input
   with `parseMoney` (never `parseFloat * 100`). Negative values use a true minus `−`.
6. Demo data is only ever shown with a persistent "Demo data" banner and a one-click "Remove demo data".

## Patterns (inspired by beautifului.dev — patterns, not copied components)

- **Sidebar navigation** (web): dark or canvas sidebar, compact section labels, active item marked with
  a chartreuse indicator; collapses to icons.
- **Status filter chips with counts** for transaction types / planner status: `All 42 · Expenses 30 · Income 8 · Transfers 4`.
- **Insight cards**: one-line narrative + signed figure + tiny sparkline ("Food spending is 18% ahead of pace").
- **Records tables** with sticky header, right-aligned tabular amounts, muted meta row, aggregate footer row.
- **Command-style search** with instant filtering and a helpful empty state.
- **Review-before-commit cards** (e.g. "Can I afford this?" verdict card with reasons and actions).
- **Expandable "why" panels** explaining how a forecast number was computed (show assumptions list).
- **Skeleton loading** that mirrors final layout; empty states with a single clear next action.

## Icons

Rune Icons (Apache-2.0, bundled locally, never hotlinked): `runeicons-react` (web) and
`runeicons-react-native` (mobile, uses react-native-svg). Outline style, 24px grid, ~1.5–2px stroke.
Wrap them in a single local `Icon` component so the icon set can be swapped in one place.

## Mobile

Source of truth: `apps/mobile/src/lib/theme.ts`, mirrored in `apps/mobile/tailwind.config.js`.

### Colour

| Colour | Value | Use |
|---|---|---|
| Black | `#000000` | Text, the balance card, anything selected |
| White | `#FFFFFF` | Every background |
| Chartreuse | `#E4F222` | The one accent: the Add button, the main button of a screen, card art |
| Dark gray | `#595959` | Labels and details |
| Mid gray | `#949494` | Outlines and placeholders |
| Light gray | `#D9D9D9` | Dividers, past months, progress tracks |
| Soft gray | `#F2F2F2` | Panels, round icon holders, secondary buttons |
| Red | `#B42318` | The final delete button; money that is overdue, over budget or below zero; refused changes |

Income is told apart by its "+" and heavier weight, not by green. Transfers are gray and unsigned.

### Type

**Geist** (OFL, bundled) in 400, 500 and 600, with tabular figures on money. Body text is 14px, details
12px, screen titles 22px. Each screen has at most one main number (28px, centavos smaller and gray).

### Structure

- Header: title on the left, at most one 40px round button on the right. Screens opened over another
  one close with an X in that same place.
- Floating navigation bar: Home, Transactions, Add, Spending, Accounts. Main screens pad their end with
  `useNavBarSpace()` so the last row scrolls clear of it.
- Everything else is in the menu, opened from Home.
- One scrolling area per screen. Choices open in a bottom sheet.
- Tap areas are at least 44px, even where the visible pill is 30px.

### Logo

Dot-matrix "mm." (`Logo`, geometry in `src/lib/dotLogo.ts`), or "m." in square places. Not below 15px
tall: the dots run together, so the notification icon is a solid "m". After changing the mark, update and
run `apps/mobile/scripts/generate-brand-assets.mjs`.

### Entries added by AI

An entry tagged `ai` shows an "AI" label and an Undo button. Whatever creates entries on the user's behalf
must add that tag; without it the entry looks like one the user typed.
