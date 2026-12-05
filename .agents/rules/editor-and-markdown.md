# Editor & Markdown Rules

Apply these constraints whenever modifying `src/editor/` or `src/markdown/`.

## 1. Dual-Mode Single Source of Truth

- `useAppStore` (`src/store/appStore.ts`) owns the canonical Markdown string per `DocumentTab`.
- `WysiwygEditor.tsx` (ProseMirror) and `SourceEditor.tsx` (CodeMirror 6) must stay synchronized through store state without dropping cursor context, triggering circular updates, or mutating the other mode's content silently.
- Mode switches (`wysiwyg` ↔ `source`) serialize/parse cleanly via `src/markdown/parser.ts` and `src/markdown/serializer.ts`.

## 2. Markdown Schema & Round-Trip Invariants

- All supported Markdown constructs must align across `src/markdown/schema.ts`, `parser.ts`, `serializer.ts`, and `paste.ts`:
  - Headings, paragraphs, emphasis/strong/code/strike/links
  - Bullet, ordered, and nested GFM task lists (`[ ]` / `[x]`, styled cross-platform in `src/styles/editor.css`)
  - GFM tables (`prosemirror-tables`) with column alignment and `TableToolbar.tsx` actions
  - Fenced code blocks (`CodeBlockView.ts`) and local/remote images (`ImageNodeView.ts`)
- Any change to parsing, serialization, schema nodes/marks, or smart paste **must** include round-trip unit tests in `src/markdown/__tests__/`.

## 3. Search & Match Scroll Visibility

- Navigating search matches (Next / Previous / Find) must always scroll the active match into view inside the editor viewport:
  - **WYSIWYG mode**: use `scrollMatchIntoView` in `src/editor/plugins.ts`.
  - **Source mode**: scroll the active match centered into view inside `src/editor/SourceEditor.tsx`.
- Task-list items and custom NodeViews must preserve clean CSS/DOM layout inside `#write` across all 6 themes.

## 4. ProseMirror Transaction Discipline

- Mutate editor document state exclusively through ProseMirror transactions (`tr`), commands (`src/editor/commands.ts`), keymaps (`src/editor/keymap.ts`), or input rules (`src/editor/inputRules.ts`).
- Keep custom NodeViews (`CodeBlockView.ts`, `ImageNodeView.ts`) self-contained: manage event listeners and DOM cleanup cleanly inside `destroy()`.
