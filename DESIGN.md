# Design System — SpecLog

## Direction & Aesthetic

SpecLog uses a high-contrast **Daylight Retail-Field** visual language built for rapid mobile capture inside brightly lit computer malls and showrooms.

- **Shell Chrome**: Anodized Slate (`#131C1F`) for the mobile top bar and desktop navigation rail.
- **Working Canvas**: Crisp Cool Fog (`#F4F6F5`) with elevated white cards (`#FFFFFF`) and recessed Spec-Strip cells (`#EBF0EE`).
- **Primary Accent**: Precision Teal (`#0D6E6E`) with dark-hover (`#095656`) and pale tint (`#E2F2F1`).
- **Status Tokens**: Distinct non-ambiguous retail stock colors (`In Stock`, `Last Unit`, `Order 2–3d`, `Out of Stock`) plus call (`#E3F1F1` / `#084D4D`) and WhatsApp (`#E7F7EE` / `#0C6B39`) pill actions.

## Typography

- **UI Sans**: `Manrope` (weights 400, 500, 600, 700, 800) with tabular numerals (`font-variant-numeric: tabular-nums`) on pricing, counts, and storage stats.
- **Hardware Telemetry / Specs**: `JetBrains Mono` (weights 500, 600, 700) used exclusively in the Spec-Strip Matrix, hardware spec tables, compare grid, and phone numbers.
- **Mobile Zoom Prevention**: All `<input>`, `<select>`, and `<textarea>` controls enforce `font-size: 16px` minimum.

## Layout & Breakpoints

- **Mobile (`320px–899px`)**: Sticky top bar, single-column (`320–639px`) or 2-column (`640–899px`) card grid, fixed 4-tab Bottom Navigation Bar, thumb-zone floating `+ Log Laptop` CTA, and slide-up full-height modal sheets.
- **Desktop (`>= 900px`)**: Persistent `240px` left rail in `#131C1F`, multi-column card grid (2 cols at `640px+`, 3 cols at `1220px+`), and centered `680px` modal dialogs.

## Signature Patterns

- **Monospace Spec-Strip Matrix**: Compact 2-column inset hardware bar inside every laptop card displaying `CPU`, `GPU`, `RAM`, `Storage`, and wide `Display`.
- **ChipSelect Grid**: Wrapping tappable preset pills (`min-height: 38px`) with instant custom-input toggle for rapid one-handed spec entry.
- **Per-Laptop Phone Contacts**: Every laptop maintains its own labeled phone list with direct `tel:` Call, `wa.me` WhatsApp inquiry, and quick-copy chips from its parent shop.
