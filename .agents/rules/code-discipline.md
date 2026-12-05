# Code Discipline Rules

Apply these rules across all TypeScript, React, CSS, and Rust code in this repository.

## 1. 防过度防御 (No Over-Defensive Coding)

- Do not add defensive `if` guards, null checks, or fallback branches for states already made impossible by TypeScript types, Rust enums/structs, or internal module contracts.
- If a genuine rare edge case or concurrency race exists, explain the real probability and confirm with the user before adding defensive code.

## 2. 入口单次校验 (Single Boundary Validation)

Validate untrusted external inputs **once at the entry point**, convert them into well-typed domain structures, and let typed values flow through internal modules without re-validating:

- Filesystem paths & Tauri IPC payloads (`src/services/fsBridge.ts` and `src-tauri/src/*.rs`)
- User-supplied regex/search queries (`FindReplaceBar.tsx`, `WorkspaceSearch.tsx`, `src-tauri/src/commands.rs`)
- `localStorage` persisted JSON (`src/store/appStore.ts`)
- Remote HTTP responses (`src-tauri/src/webdav.rs`, `src-tauri/src/updater.rs`)

## 3. 拒绝提前抽象 (No Premature Abstraction)

- Inline single-use logic where it belongs instead of extracting one-off helpers or pass-through wrapper functions.
- Only extract shared helpers when multiple call sites genuinely share identical non-trivial logic.

## 4. 控制复杂度 (Control Flow & Error Handling)

- Avoid unnecessary `try/catch` blocks; catch only at boundaries where an operation can legitimately fail and a meaningful recovery or user-facing message is needed.
- Prefer flat functions with early returns over deeply nested conditionals.
- Keep single functions concise and focused on one responsibility.

## 5. Strict Types (TypeScript & Rust)

- **Never use `any`**. TypeScript runs in strict mode (`tsc --noEmit`).
- Use `unknown` only at external/catch boundaries and narrow explicitly (`typeof`, `instanceof`, type guards) before accessing properties.
- **Never use `as` to suppress or bypass type errors**. Prefer proper generics, discriminated unions, or type predicates.
- Maintain zero ESLint warnings (`eslint src --max-warnings 0`).

## 6. Cleanliness

- Comments explain **_why_**, never **_what_**. Preserve existing unrelated comments and docstrings.
- Zero `TODO` / `FIXME` placeholders, leftover `console.log` / `dbg!` debug statements, commented-out code blocks, or orphan exports.

## 7. Clean-Room Originality

- Every source file, stylesheet, icon, menu label, and UI component must be 100% original clean-room code.
- Never copy, port, bundle, or reference proprietary Typora binaries, source code, assets, or licensing mechanisms.
