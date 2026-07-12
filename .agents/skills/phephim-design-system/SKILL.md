---
name: phephim-design-system
description: The core design language and aesthetic guidelines for PhePhim UI components, focusing on high-contrast black and white styling, white borders, and minimalist interactions. Trigger this skill whenever you are asked to design, style, or create new UI components like buttons, inputs, tabs, or switches.
---

# PhePhim UI Design System

When designing or modifying UI components (buttons, switches, inputs, tabs, cards) for this project, you **MUST** adhere to the following high-contrast, minimalist design language.

## Core Aesthetic

The design language relies on stark contrast between deep blacks and bright whites, creating a premium, cinematic feel. Avoid excessive gray backgrounds or generic colors unless necessary for subtle disabled states.

## General Component Styling Rules

### 1. Containers and Wrappers

- **Background**: Typically transparent (`bg-transparent`) or deep dark (`bg-[#0a0a0a]` or `bg-black`).
- **Borders**: Use solid white borders for active or interactive containers, or semi-transparent white borders (`border-white/20`, `border-white/50`) for subtle outlines.
  - Example: `border border-white bg-transparent rounded-lg`

### 2. Interactive Elements (Buttons, Tabs, Switches)

- **Inactive State**:
  - Background: Transparent or very subtle (`bg-white/5`).
  - Text: Muted white (`text-white/60` or `text-zinc-400`).
  - Hover: Text brightens to `text-white` and background slightly lightens.
- **Active / Primary State**:
  - Background: Solid white (`bg-white`).
  - Text: Solid black (`text-black`).
  - Extra flair (optional but recommended for primary actions): A subtle white glow `shadow-[0_0_15px_rgba(255,255,255,0.3)]` or bold font weight (`font-bold`, `font-black`).
- **Shapes**: Prefer pill shapes (`rounded-full`) for toggle buttons/switches, and smooth rounded rectangles (`rounded-lg` or `rounded-md`) for form inputs and larger buttons.

### 3. Inputs & Search Bars

- **Background**: Dark (`bg-[#121214]`).
- **Border**: Thin white border that brightens on focus (`border border-white/20 focus:border-white/50`).
- **Text**: White text with muted placeholders (`text-white placeholder-zinc-500`).
- **Focus Ring**: Disable default browser outlines (`focus:outline-none`).

### 4. Spacing and Typography

- **Compactness**: Keep padding tight for a sleek, compact look (e.g., `px-4 py-2` or `px-5 py-2.5`). Use `whitespace-nowrap` on buttons to prevent text wrapping.
- **Typography**: Use bold weights (`font-bold` or `font-black`) for labels and active states to maintain strong visual hierarchy against the dark background.

## Example: The TabSwitcher Pattern

This is the golden standard for toggles and switches in PhePhim:

- Outer wrapper: `flex border border-white bg-transparent p-0.5 rounded-lg select-none`
- Active tab: `bg-white text-black font-bold shadow-sm rounded-md`
- Inactive tab: `bg-transparent text-white/60 hover:text-white`

## Example: Search Input Pattern

- Wrapper: `flex relative group`
- Input: `w-full bg-[#121214] border border-white/20 rounded-l-md py-2 px-4 text-white focus:outline-none focus:border-white/50`
- Submit Button: `bg-zinc-800 text-white border-y border-r border-white/20 rounded-r-md`

## Mission

Whenever the user asks to "make it look good", "design a button", or "style this component", immediately consult these rules and output Tailwind CSS classes that perfectly match this black-and-white, bordered cinematic aesthetic.
