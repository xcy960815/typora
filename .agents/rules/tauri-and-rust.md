# Tauri & Rust Backend Rules

Apply these rules whenever modifying `src-tauri/` or `src/services/fsBridge.ts`.

## 1. IPC Boundary & Command Registration

- Register all Tauri commands in `src-tauri/src/lib.rs` (`tauri::generate_handler![...]`).
- Expose typed frontend wrappers solely through `src/services/fsBridge.ts`; avoid scattering raw `invoke(...)` strings across UI components or Zustand actions.
- Keep TypeScript payload types in `src/types.ts` strictly aligned with Rust `serde::{Serialize, Deserialize}` structs (matching `camelCase` / `snake_case` field names).

## 2. Input Validation & Security

- Validate external inputs once at the Rust command entry (`commands.rs`, `webdav.rs`):
  - Normalize and verify filesystem paths before disk I/O or asset copying.
  - Validate remote URLs and HTTP schemes before issuing network requests.
  - Guard user regex patterns cleanly and propagate readable errors via `Result<T, String>`.
- Never log, persist in plain error strings, or echo user credentials (WebDAV passwords) back in error messages.
- Any new Tauri plugin permissions or protocol scopes must be declared explicitly in `src-tauri/capabilities/default.json` and `src-tauri/tauri.conf.json`.

## 3. Native Menu & Event Bridge

- `src-tauri/src/menu.rs` builds native desktop menus for both `"zh-CN"` and `"en-US"`.
- Keep menu item IDs synchronized between `menu.rs` (Rust) and `src/hooks/useMenuBridge.ts` (TypeScript), and ensure `sync_menu` updates recent files/workspaces and localized labels accurately.

## 4. WebDAV & Updater Plugins

- In `webdav.rs`, set explicit request timeouts on HTTP clients (`reqwest`) so offline or unreachable endpoints fail predictably without hanging background tasks.
- App updates use `tauri-plugin-updater` + `tauri-plugin-process` configured via `src-tauri/tauri.conf.json` (`pubkey` + GitHub Releases `latest.json` endpoint) and wrapped cleanly in `src/services/fsBridge.ts`. Never store signing private keys in the repo.
- Run `cd src-tauri && cargo test && cargo check` after every Rust edit, and add unit tests (`#[cfg(test)]`) for parsing, path handling, and sync logic.
