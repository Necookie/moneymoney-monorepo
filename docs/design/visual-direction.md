# Money Money: Visual Direction

**Tagline:** Know your money before you spend it.

Web and mobile share one look: black, white, one accent, Geist. Minimal, high contrast, easy to scan.
Same places, same names and same order in both apps.

## Colour

Web and shared code read `packages/design-tokens`; mobile mirrors it in `apps/mobile/src/lib/theme.ts` and
`apps/mobile/tailwind.config.js`.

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

## Type

**Geist** (OFL, bundled, never loaded from Google) in 400, 500 and 600, with tabular figures on money. Body text is 14px, details
12px, screen titles 22px. Each screen has at most one main number (28px, centavos smaller and gray).

Income is never confused with spending on the web calendar either: money in is outlined with a "+", money out
is a gray fill.

## Structure

- Main places: Home, Transactions, Add, Spending, Accounts. Everything else is in the menu.
- **Phones (mobile app and narrow web):** title on the left, one 40px round button on the right, floating
  navigation bar with Add in the middle. Pages pad their end so the last row scrolls clear of the bar.
- **Wide web (1024px and up):** white sidebar with Add on top, the main places, then the menu items.
  Pages use two columns where that saves scrolling.
- One scrolling area per screen. Long tables grow with "Show more" instead of getting their own scroll bar.
- Choices open in a dialog; on phones it is a bottom sheet.
- Add opens on the amount, with the last used account chosen. Saving offers Undo.
- Lists are flat rows, not boxes: round icon, name over details, amount on the right.
- Buttons and filters are pills. One chartreuse button per dialog; page actions are gray.
- Tap areas are at least 44px, even where the visible pill is smaller. Focus is always visible.

## Financial honesty rules (product requirements — enforce in UI copy and visuals)

1. **Actual vs projected are always visually distinct.** Actual history = solid ink line/area.
   Projection = dashed muted line with a soft band. Label "Actual" and "Projected"; mark "Today".
2. **Never present uncertain income as cash.** Show confidence (Confirmed / Likely / Uncertain) as
   small chips; uncertain amounts are muted and excluded from "Safe to spend".
3. Planned items never change the "Actual balance" figure. Copy: "Planned items change projections only".
4. Transfers between own accounts are never shown as income or spending.
5. Money formatting: `₱1,234.50` via `formatMoney` from `@mm/finance-engine`; parse user input
   with `parseMoney` (never `parseFloat * 100`). Negative values use a true minus `−`.
6. Demo data is only ever shown with a persistent "Demo data" banner and a one-click "Remove demo data".

## Icons

Rune Icons (Apache-2.0, bundled locally, never hotlinked): `runeicons-react` (web) and
`runeicons-react-native` (mobile, uses react-native-svg). Outline style, 24px grid, ~1.5–2px stroke.
Wrap them in a single local `Icon` component so the icon set can be swapped in one place.

## Logo

Dot-matrix "mm." (`Logo` in each app), or "m." in square places. Not below 15px tall: the dots run together,
so the notification icon is a solid "m". After changing the mark on mobile, update
`apps/mobile/src/lib/dotLogo.ts` and run `apps/mobile/scripts/generate-brand-assets.mjs`; on the web it is in
`apps/web/src/components/brand.tsx`.

## Entries added by AI

An entry tagged `ai` shows an "AI" label and an Undo button. Whatever creates entries on the user's behalf
must add that tag; without it the entry looks like one the user typed.
