# Tauri & Rust Backend Rules

Apply these rules whenever modifying `src-tauri/` or `src/services/fsBridge.ts`.

## 1. IPC Boundary & Command Registration

- Register all Tauri commands in `src-tauri/src/lib.rs` (`tauri::generate_handler![...]`).
- Expose typed frontend wrappers solely through `src/services/fsBridge.ts`; avoid scattering raw `invoke(...)` strings across UI components or Zustand actions.
- Keep TypeScript payload types in `src/types.ts` strictly aligned with Rust `serde::{Serialize, Deserialize}` structs (matching `camelCase` / `snake_case` field names).

## 2. Input Validation & Security

- Validate external inputs once at the Rust command entry (`commands.rs`, `webdav.rs`, `updater.rs`):
  - Normalize and verify filesystem paths before disk I/O or asset copying.
  - Validate remote URLs, HTTP schemes, and GitHub `owner/repo` / tag strings before issuing network requests.
  - Guard user regex patterns cleanly and propagate readable errors via `Result<T, String>`.
- Never log, persist in plain error strings, or echo user credentials (WebDAV passwords, optional GitHub access tokens) back in error messages.
- Any new Tauri plugin permissions or protocol scopes must be declared explicitly in `src-tauri/capabilities/default.json` and `src-tauri/tauri.conf.json`.

## 3. Native Menu & Event Bridge

- `src-tauri/src/menu.rs` builds native desktop menus for both `"zh-CN"` and `"en-US"`.
- Keep menu item IDs synchronized between `menu.rs` (Rust) and `src/hooks/useMenuBridge.ts` (TypeScript), and ensure `sync_menu` updates recent files/workspaces and localized labels accurately.

## 4. Network Modules (`webdav.rs` & `updater.rs`)

- Set explicit request timeouts on HTTP clients (`reqwest`) so offline or unreachable endpoints fail predictably without hanging background tasks.
- `updater.rs`: validate GitHub Release tags as semantic versions (`v?X.Y.Z...`), support optional Bearer token authentication for private repositories, and select platform-matching installer assets (`aarch64`/`x64` macOS, `x64` Windows, `x64` Linux).
- Run `cd src-tauri && cargo test && cargo check` after every Rust edit, and add unit tests (`#[cfg(test)]`) for parsing, path handling, sync logic, and semver/asset selection.
