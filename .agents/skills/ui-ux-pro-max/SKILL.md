---
name: ui-ux-pro-max
description: Use when designing, implementing, reviewing, or improving THREADZ customer storefront and admin dashboard UI/UX. Apply UI UX Pro Max design-system reasoning, responsive layout, accessibility, typography, palettes, component guidance, and stack-specific rules before coding.
---

# UI UX Pro Max — THREADZ project skill

Use the upstream UI UX Pro Max skill as the source of truth. Do not invent its design-system catalog or claim the upstream search engine is available unless its installed files exist locally.

## Install the full upstream skill in this repository

From the THREADZ repository root, run:

```bash
npx ui-ux-pro-max-cli init --ai codex
```

This generates the complete Codex-compatible skill under `.agents/skills/`, including the search engine, design data, templates, and stack guidance. Keep generated upstream files intact and commit them with the project.

## THREADZ design workflow

Before implementing a new screen or redesign:

1. Identify the product surface: customer storefront, checkout/account, or separate admin dashboard.
2. Generate a design system for premium fashion e-commerce using the installed UI UX Pro Max search tool. Prefer editorial luxury, restrained neutrals, strong product photography, elegant typography, and clear conversion paths.
3. Retrieve stack-specific guidance for the actual framework in this repository; do not assume a framework without inspecting the codebase.
4. Apply responsive behavior at mobile, tablet, laptop, and wide desktop widths.
5. Check accessibility: semantic controls, keyboard focus, readable contrast, labels, reduced motion, and no color-only status cues.
6. Validate layouts for overflow, long product names, empty/loading/error states, and touch targets.
7. Keep customer-facing navigation free of admin links. Treat the admin dashboard as a separate protected experience.

## Brand constraints

- Brand: THREADZ
- Tagline: Style That Moves With You.
- Store categories: Men, Women, Kids, New Arrivals, Accessories.
- Visual direction: premium international fashion retail, editorial photography, modern luxury, refined typography, subtle motion, responsive glass navigation where appropriate.
- Preserve existing Firebase authentication, data, cart, and checkout behavior when changing presentation.
