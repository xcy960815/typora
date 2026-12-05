# UI & Styling Rules

All desktop chrome and interactive controls must look and behave identically across macOS, Windows, and Linux and adapt cleanly across all 6 built-in themes.

## 1. Cross-Platform Unified Controls (No Native Browser Controls)

- **Dialogs**: Never call `window.alert`, `window.confirm`, or `window.prompt`. Use `openConfirm` / `openPrompt` from `src/components/AppDialog.tsx`, or build modals with `src/components/ui/Dialog.tsx`.
- **Selects & Time Inputs**: Never render native `<select>` or `<input type="time">`. Use `Select` / `SelectItem` from `src/components/ui/Select.tsx` (for fixed times like WebDAV daily sync, use separate HH and MM Radix `Select` controls).
- **Switches**: Never render native `<input type="checkbox">` for settings toggles. Use `Switch` from `src/components/ui/Switch.tsx`.
- **Sliders**: Never render native `<input type="range">`. Use `Slider` from `src/components/ui/Slider.tsx`.

## 2. Tailwind CSS v4 & Semantic Theme Tokens

- Use semantic utility classes mapped in `src/styles/base.css` (`@theme inline`) for all UI chrome instead of hardcoded hex/rgba colors:
  - Surfaces & text: `bg-bg`, `text-fg`, `text-muted`, `bg-sidebar`, `bg-panel`, `bg-code`, `bg-active-bg`, `bg-hover`, `bg-highlight`
  - Borders, accents & elevation: `border-border`, `bg-accent`, `text-accent`, `shadow-panel`
- Always write **canonical Tailwind CSS v4 classes** with zero `suggestCanonicalClasses` diagnostics:
  - Use fractional spacing scale where supported (`py-1.25`, `py-1.75`, `h-9.5`, `max-w-105`) rather than arbitrary pixel values (`py-[5px]`, `h-[38px]`).
  - Use shorthand utilities (`size-4` instead of `w-4 h-4`, `inset-0`, `px-*`/`py-*`).
- Never remove the Tailwind Preflight protections for `#write ul`, `#write ol`, and `#write img` inside `src/styles/theme-github.css` or `src/styles/editor.css`.
- Markdown content typography belongs in `src/styles/editor.css` and `src/styles/theme-*.css`, not inside Tailwind component classes.

## 3. Overlays, Focus & Pointer Behavior

- Keep `<FindReplaceBar />` rendered outside the scrollable `#editor-pane` container in `src/App.tsx` so it stays pinned during scrolling.
- On editor toolbars and search navigation buttons that act on the active selection/cursor, attach `onMouseDown={e => e.preventDefault()}` so clicking buttons never steals editor focus or collapses selection.
- In `src/editor/ContextMenu.tsx`:
  - Scope `group-hover` highlight styles to the submenu trigger row only—never apply `group-hover:bg-hover` to nested submenu buttons.
  - Keep viewport boundary checks so submenus flip leftward when near the right window edge.

## 4. Internationalization (`src/i18n.ts`)

- Every user-visible label, placeholder, tooltip, dialog message, status indicator, or update notice must have entries in both `zh-CN` and `en-US` inside `src/i18n.ts`.
- Never hardcode single-language UI copy directly in JSX components.
