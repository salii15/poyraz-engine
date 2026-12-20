# Accessibility Guide (WCAG 2.1 AA)

Poyraz Engine, Poyraz Studio, and Poyraz Arcade are built to be usable with keyboards, screen readers, high-contrast displays, reduced-motion preferences, and comfort-first XR settings.

## Implemented Accessibility Features

### 1. Keyboard Navigation & Focus Management
- **Skip Link**: Press `Tab` on load in Poyraz Studio to reveal **"Skip to 3D viewport"** (`#main-viewport`).
- **High-Contrast Focus Rings**: Global `2px solid #58efcb` `:focus-visible` indicators across Studio toolbars, inspector controls, modals, Arcade buttons, and XR controls (WCAG 2.4.7 & 1.4.11).
- **Quick Find Command Palette (`Ctrl+K` / `⌘+K`)**: Implements ARIA `combobox` + `listbox` semantics with `ArrowUp`, `ArrowDown`, `Home`, `End`, `Enter`, `Escape`, and automatic focus restoration when closed.

### 2. Screen Readers & Live Announcements
- **ARIA Live Regions**: `<LiveStatus />` announces gameplay outcomes (Win / Game Over / Pause), XR session state transitions (VR Active / AR Active), errors (`role="alert"`), and Quick Find result counts (`aria-live="polite"`) without interrupting focus.
- **Semantic Landmarks & Labels**: Interactive icon-only controls carry localized `aria-label` and `aria-pressed` attributes synchronized with the active `i18n` locale and `<html lang="...">`.

### 3. Visual & Motion Preferences
- **Reduced Motion (`prefers-reduced-motion: reduce`)**: Automatically disables CSS transitions and UI animations, and exposes the `useReducedMotion()` React hook for components.
- **High Contrast (`prefers-contrast: more`)**: Increases panel divider contrast, muted label brightness, and button borders.
- **Game UI Contrast Preset**: Built-in **High Contrast** HUD preset and scalable score counter (`75%`–`125%`) in the Game UI Designer.

### 4. Spatial XR Comfort & Accessibility
- **30° Comfort Snap Turning**: Enabled by default in VR to reduce motion sickness.
- **Seated Mode (`local` reference space)**: Allows full VR play while seated without requiring room-scale floor standing.
- **Teleport & Smooth Locomotion Options**: Creators can enable teleport-only, smooth-only, or hybrid locomotion per scene.

---

## Core Keyboard Shortcuts

| Context | Shortcut | Action |
| --- | --- | --- |
| Studio | `Ctrl+K` / `⌘+K` | Open Quick Find command palette |
| Studio | `Q` / `W` / `E` / `R` | Select / Move / Rotate / Scale tool |
| Studio | `F` | Focus camera on selected object |
| Studio | `F5` | Play scene in Poyraz Arcade |
| Studio | `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| Studio | `Ctrl+S` / `Ctrl+O` | Save / Open `.poyproj` |
| Studio | `Shift` (while transforming) | Temporary grid/angle snap |
| Arcade | `W A S D` / Arrows | Move / Steer / Pitch |
| Arcade | `Space` | Jump / Brake |
| Arcade | `Shift` | Sprint |
| Arcade | `E` | Board / Exit vehicle |
| Arcade | `R` | Reset vehicle |
| Arcade | `Esc` | Pause / Resume |
