# Workflow, Verification & Release Rules

## 1. Mandatory Verification Gate

Run all applicable checks before committing or pushing to `origin/main`:

```bash
pnpm format && pnpm format:check
pnpm typecheck
pnpm lint
pnpm test
pnpm build
cd src-tauri && cargo test && cargo check
```

Zero ESLint warnings (`--max-warnings 0`), zero Prettier diffs, zero TypeScript errors, and 100% passing unit tests are required.

## 2. Formatting & Line Endings

- `.gitattributes` enforces **LF (`\n`)** line endings across text files (`* text=auto eol=lf`), preventing Windows CRLF failures in CI.
- Prettier formats `.ts`, `.tsx`, `.css`, `.json`, `.yml`, and `.md` files (including `README*.md`, `AGENTS.md`, and `.agents/**/*.md`). Always run `pnpm format` after doc or code edits.

## 3. Git Hooks & Commit Conventions

- **Pre-commit** (`.husky/pre-commit`): runs `pnpm exec lint-staged` and `pnpm typecheck`.
- **Commit message** (`.husky/commit-msg`): enforces Conventional Commits (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`).
- Remote `origin` is `https://github.com/xcy960815/xingwen.git` (`main`). Push only after full verification passes.
- Never stage or commit scratch files, temporary directories, or local build artifacts.

## 4. CI & Multi-Platform Releases (`.github/workflows/release.yml`)

- Triggered automatically when pushing a git tag (e.g., `git tag v0.1.2 && git push origin v0.1.2`).
- Matrix builds 4 targets:
  1. `macos-latest` (`aarch64-apple-darwin`)
  2. `macos-latest` (`x86_64-apple-darwin`)
  3. `ubuntu-22.04` (`x86_64-unknown-linux-gnu`)
  4. `windows-latest` (`x86_64-pc-windows-msvc`)
- **Critical CI Invariants**:
  - Keep `git config --global core.autocrlf false` before `actions/checkout@v4` on Windows runners so LF-enforced files pass `pnpm format:check`.
  - Keep `pnpm format:check && pnpm typecheck && pnpm lint && pnpm test` **before** the tag version sync step (which edits `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`).
  - Keep `releaseDraft: true` with `includeUpdaterJson: true` during matrix builds and publish via the dependent `publish-release` job so parallel targets do not race on `latest.json`.
  - Local `pnpm tauri build` requires `TAURI_SIGNING_PRIVATE_KEY` in the shell environment because `createUpdaterArtifacts` is enabled.

## 5. Local macOS Installation Safety

- **Never overwrite `/Applications/Typora.app`** if a genuine licensed Typora installation (`abnerworks.Typora`) exists on the machine.
- Install local development/testing builds to `/Applications/Xingwen.app` (product name `Xingwen`, identifier `com.xcy960815.typora`).
