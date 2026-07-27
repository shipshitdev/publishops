---
version: "alpha"
name: relaypress Design System
description: "Editorial modernist system: warm paper publication surfaces, restrained operator chrome, vermilion actions, and explicit authority states."

colors:
  primary: "#0f172a"
  bg-primary: "#ffffff"
  bg-secondary: "#fafaf8"
  bg-tertiary: "#f5f5f0"
  bg-elevated: "#ffffff"
  bg-hover: "#f0f0eb"
  text-primary: "#0f172a"
  text-secondary: "#475569"
  text-muted: "#94a3b8"
  accent: "#c63a1f"
  accent-hover: "#a92f1b"
  accent-foreground: "#ffffff"
  success: "#08783e"
  warning: "#995000"
  danger: "#dc2626"
  agent: "#c63a1f"
  done: "#315c4a"

typography:
  sans:
    fontFamily: "Manrope"
  serif:
    fontFamily: "Newsreader"
  mono:
    fontFamily: "IBM Plex Mono"

rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px

spacing:
  base: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px

components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.md}"
    padding: 8px 16px
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.md}"
    padding: 8px 16px
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: 8px 16px
  button-ghost-hover:
    backgroundColor: "{colors.bg-hover}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: 8px 16px
  card:
    backgroundColor: "{colors.bg-elevated}"
    rounded: "{rounded.lg}"
    padding: 16px
  input:
    backgroundColor: "{colors.bg-secondary}"
    textColor: "{colors.text-primary}"
    rounded: "{rounded.md}"
    padding: 8px 12px
  nav:
    backgroundColor: "{colors.bg-tertiary}"
    textColor: "{colors.text-secondary}"
    padding: 8px 16px
  badge-success:
    backgroundColor: "{colors.success}"
    textColor: "{colors.bg-primary}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  badge-warning:
    backgroundColor: "{colors.warning}"
    textColor: "{colors.bg-primary}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  badge-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.bg-primary}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  badge-agent:
    backgroundColor: "{colors.agent}"
    textColor: "{colors.bg-primary}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  badge-done:
    backgroundColor: "{colors.done}"
    textColor: "{colors.bg-primary}"
    rounded: "{rounded.sm}"
    padding: 2px 8px
  tooltip:
    backgroundColor: "{colors.bg-hover}"
    textColor: "{colors.text-secondary}"
    rounded: "{rounded.md}"
    padding: 4px 8px
  caption:
    backgroundColor: transparent
    textColor: "{colors.text-muted}"
  link:
    textColor: "{colors.primary}"
  link-hover:
    textColor: "{colors.accent-hover}"
---

## Overview

RelayPress pairs an editorial, paper-like public surface with a compact operator workspace. Vermilion identifies callable actions and agent activity; green identifies decisions and completed delivery.

## Colors

The palette uses layered light surfaces for visual hierarchy instead of shadows or outlines.

**Surface layers (lightest to darkest):**
- **bg-primary (#ffffff)** — page background
- **bg-secondary (#fafaf8)** — sidebar, nav panels
- **bg-tertiary (#f5f5f0)** — grouped content areas
- **bg-elevated (#ffffff)** — cards, floating panels
- **bg-hover (#f0f0eb)** — interactive hover state

**Text scale:**
- **text-primary (#0f172a)** — headings, important content
- **text-secondary (#475569)** — body text, descriptions
- **text-muted (#94a3b8)** — labels, placeholders, timestamps

**Borders** (not in YAML — these use rgba for transparency):
- **border:** rgba(0, 0, 0, 0.08) — subtle dividers
- **border-strong:** rgba(0, 0, 0, 0.15) — emphasized dividers

**Semantic colors:**
- **accent (#c63a1f)** — primary actions, CTA buttons, and agent operations
- **success (#08783e)** — positive states, confirmations
- **warning (#995000)** — caution, pending states
- **danger (#dc2626)** — errors, destructive actions
- **agent (#c63a1f)** — AI/agent activity indicators
- **done (#315c4a)** — completed states

## Typography

Two typefaces cover all use cases:

- **Manrope** — operator UI text, labels, and controls.
- **Newsreader** — publication headlines, article bodies, and editorial statements.
- **IBM Plex Mono** — code blocks, technical strings, state, and provenance.

System fonts are fallbacks only, never used as primary typeface.

## Layout

Built on a **4px base unit**. All spacing values are multiples of this base:

| Token | Value | Usage |
|-------|-------|-------|
| base | 4px | Tight gaps: icon-to-text, inline elements |
| sm | 8px | Element padding, list item gaps |
| md | 16px | Card padding, section gaps |
| lg | 24px | Section separators, major groupings |
| xl | 32px | Page-level margins, hero spacing |

The public surface uses a restrained 32px paper rule. The operator workspace uses a subtle vermilion radial tint for depth.

## Elevation & Depth

Depth comes from **background color layering**, not box-shadows. Five surface layers (bg-primary → bg-hover) create visual hierarchy.

Shadows are reserved for floating elements only:
- **Tooltips, dropdowns:** `rgba(0, 0, 0, 0.08) 0px 2px 4px`
- **Modals, sheets:** `rgba(0, 0, 0, 0.15) 0px 4px 12px`

## Shapes

Consistent corner radius scale:

| Token | Value | Usage |
|-------|-------|-------|
| sm | 6px | Tags, badges, small pills |
| md | 8px | Buttons, inputs, selects (default) |
| lg | 12px | Cards, panels, containers |
| xl | 16px | Dialogs, sheets, modals |

## Components

**Button (primary):** Accent background (#c63a1f) with white text (#ffffff). 8px radius, 8px/16px padding. Hover shifts to #a92f1b.

**Button (ghost):** Transparent background, dark text. Same radius and padding. Hover shows bg-hover layer.

**Card:** bg-elevated background (#ffffff). 12px radius, 16px padding. No border by default; optional rgba(0, 0, 0, 0.08) border for emphasis.

**Input:** bg-secondary background (#fafaf8). 8px radius, 8px/12px padding. Border on focus: rgba(0, 0, 0, 0.15).

## Do's and Don'ts

**Do:**
- Use `bg-*` utility classes, not raw hex values
- Pair Manrope with IBM Plex Mono in product UI
- Use Newsreader for public editorial hierarchy
- Use the 5-layer surface hierarchy for depth
- Use semantic colors (success/warning/danger) for status

**Don't:**
- Use dark backgrounds — this is a light-only system
- Invent colors outside the defined palette
- Use border-radius values larger than xl (16px)
- Use box-shadow for layout hierarchy — use bg layers instead
- Mix system fonts into primary text positions
