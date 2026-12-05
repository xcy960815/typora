# Repository Architecture

## Module Directory Map

```text
.
├── .github/workflows/release.yml   # Multi-platform tag release workflow (macOS arm64/x64, Linux, Windows)
├── src/
│   ├── App.tsx                     # Root workspace layout, pinned FindReplaceBar, startup update banner
│   ├── i18n.ts                     # Bilingual dictionary (zh-CN / en-US) and translator helper
│   ├── types.ts                    # Shared TypeScript interfaces & preference/sync schemas
│   ├── store/appStore.ts           # Zustand global state (tabs, workspace tree, preferences, sync, UI)
│   ├── components/
│   │   ├── ui/                     # Cross-platform Radix UI primitives: Dialog, Select, Slider, Switch
│   │   ├── AppDialog.tsx           # Promise-based confirm/prompt modal replacing native dialogs
│   │   ├── Sidebar.tsx             # Sidebar container, sort control, mode toggle (tree vs article list)
│   │   ├── FileTree.tsx            # Recursive workspace tree & file context operations
│   │   ├── OutlinePanel.tsx        # Live heading outline navigator
│   │   ├── TabBar.tsx              # Multi-document tab strip
│   │   ├── FindReplaceBar.tsx      # Pinned in-document find/replace bar
│   │   ├── QuickOpenModal.tsx      # Keyboard workspace file switcher
│   │   ├── WorkspaceSearch.tsx     # Cross-file workspace search modal/panel
│   │   ├── PreferencesModal.tsx    # Editor, theme, language, update & token preferences
│   │   ├── WebDavModal.tsx         # WebDAV server & interval/daily schedule configuration
│   │   ├── UpdateModal.tsx         # Release notes & download prompt modal
│   │   └── StatusBar.tsx           # Mode toggle, word/char stats, outline/sidebar toggles
│   ├── editor/
│   │   ├── WysiwygEditor.tsx       # ProseMirror view lifecycle & transaction sync
│   │   ├── SourceEditor.tsx        # CodeMirror 6 view lifecycle, search & centered match scrolling
│   │   ├── CodeBlockView.ts        # Custom ProseMirror NodeView for fenced code + language selector
│   │   ├── ImageNodeView.ts        # Custom ProseMirror NodeView for local/remote images
│   │   ├── ContextMenu.tsx         # Custom editor right-click menu with viewport auto-flip submenus
│   │   ├── FloatingPopover.tsx     # Link/image editing popover
│   │   ├── TableToolbar.tsx        # Contextual GFM table row/column/alignment toolbar
│   │   ├── commands.ts             # Formatting & structural ProseMirror commands
│   │   ├── inputRules.ts           # Live Markdown trigger rules (#, lists, task items, code blocks)
│   │   ├── keymap.ts               # Editor key bindings
│   │   └── plugins.ts              # Search highlight/scrollMatchIntoView & active selection plugins
│   ├── markdown/
│   │   ├── schema.ts               # ProseMirror document schema
│   │   ├── parser.ts               # markdown-it -> ProseMirror Doc parser
│   │   ├── serializer.ts           # ProseMirror Doc -> Markdown serializer
│   │   ├── paste.ts                # Smart HTML/plain-text/Markdown paste normalization
│   │   ├── outline.ts              # Heading extraction for OutlinePanel
│   │   └── stats.ts                # Word/char/line/reading-time calculation
│   ├── hooks/
│   │   ├── useFileWatcher.ts       # Poll-based external file mtime change detection
│   │   ├── useMenuBridge.ts        # Rust native menu event listener & menu state sync
│   │   └── useWebdavScheduler.ts   # Interval & daily HH:mm silent WebDAV sync timer
│   ├── services/
│   │   ├── fsBridge.ts             # Typed Tauri invoke / dialog / opener boundary
│   │   └── exporter.ts             # Standalone HTML export generator & print/PDF bridge
│   └── styles/
│       ├── base.css                # Tailwind v4 entrypoint + @theme inline token mapping
│       ├── editor.css              # Shared #write prose layout & custom task checkbox styling
│       └── theme-*.css             # 6 runtime themes: github, night, gothic, newsprint, pixyll, whitey
└── src-tauri/
    ├── tauri.conf.json             # App window config, asset protocol scope, bundle settings
    ├── capabilities/default.json   # Tauri v2 capability permissions
    └── src/
        ├── lib.rs                  # Plugin setup, menu init, invoke_handler registry
        ├── commands.rs             # File I/O, tree walk, workspace search, asset copy, mtime, windows
        ├── menu.rs                 # Native desktop menu bar & zh-CN/en-US dynamic sync
        ├── webdav.rs               # WebDAV connection test & bidirectional folder sync
        └── updater.rs              # GitHub Releases semver checker & OS/arch asset selector
```

## Core Data Flows

1. **Document Editing**: `WysiwygEditor.tsx` (ProseMirror) and `SourceEditor.tsx` (CodeMirror 6) both read and update the active tab's Markdown source through `useAppStore` (`src/store/appStore.ts`), preventing drift between modes.
2. **Filesystem & Network IPC**: Components and hooks call typed helpers in `src/services/fsBridge.ts`, which invoke Tauri commands registered in `src-tauri/src/lib.rs` (`commands.rs`, `menu.rs`, `webdav.rs`, `updater.rs`).
3. **Styling & Themes**: `src/styles/base.css` maps theme CSS variables (`--bg-color`, `--text-color`, `--border-color`, etc.) into Tailwind v4 `@theme inline` tokens (`bg-bg`, `text-fg`, `border-border`, etc.). Switching themes dynamically updates CSS variables for all 6 themes without rebuilding styles.

## Automated Test Map

- **Markdown round-trip**: `src/markdown/__tests__/markdown.test.ts`
- **Smart paste handling**: `src/markdown/__tests__/paste.test.ts`
- **Word/character stats**: `src/markdown/__tests__/stats.test.ts`
- **WebDAV scheduler**: `src/hooks/__tests__/useWebdavScheduler.test.ts`
- **HTML exporter**: `src/services/__tests__/exporter.test.ts`
- **Rust unit tests**: inline `#[cfg(test)]` suites inside `src-tauri/src/commands.rs`, `src-tauri/src/webdav.rs`, and `src-tauri/src/updater.rs`
