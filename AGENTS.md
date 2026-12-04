# Project Guidelines (`AGENTS.md`)

## Tech Stack

- **Shell**: Tauri 2 (Rust) + `tauri-plugin-dialog` + `tauri-plugin-opener`
- **Frontend**: React 19 + TypeScript (strict) + Vite + Zustand + `lucide-react`
- **Editors**: ProseMirror (`prosemirror-state`, `prosemirror-view`, `prosemirror-model`, `prosemirror-tables`, `prosemirror-schema-list`, `prosemirror-inputrules`, `prosemirror-history`, `prosemirror-keymap`) + CodeMirror 6 + `markdown-it`
- **Tests / Lint**: Vitest + ESLint 9 + Cargo test

## Code Discipline

1. **防过度防御**: Do not add defensive checks or fallback branches for impossible states or internal invariants guaranteed by TypeScript/Rust types.
2. **入口单次校验**: Validate external inputs (filesystem paths, Tauri IPC payloads, regex strings, localStorage JSON) once at the boundary; let typed data flow cleanly inside.
3. **拒绝提前抽象**: Inline single-use logic; do not create pass-through wrappers or one-off helpers.
4. **控制复杂度**: Avoid unnecessary `try/catch`; prefer early returns over deep nesting; keep single functions concise.
5. **Strict Types**: Never use `any`. Use `unknown` only at error/external boundaries and narrow before use. Never use `as` to bypass type errors.
6. **Cleanliness**: Comments explain _why_, never _what_. No TODOs, debug logs, commented-out code, or orphan exports.
7. **Clean-Room Originality**: All code, styles, and UI are 100% original clean-room implementations. No proprietary Typora code, assets, or licensing mechanisms.

## Verification Commands

- Typecheck: `pnpm tsc --noEmit`
- Lint: `pnpm lint`
- Unit tests: `pnpm test`
- Build: `pnpm build`
- Rust checks: `cd src-tauri && cargo test && cargo check`

## Git Rules

- Remote origin is `https://github.com/xcy960815/typora.git` (branch `main`); push only after full verification passes.
- Use conventional commit messages (`chore:`, `feat:`, `fix:`).
- Never stage or commit scratch/temporary files.
