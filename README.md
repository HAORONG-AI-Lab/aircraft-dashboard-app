# Aircraft Dashboard App (Tauri v2 · React 19)

Cross-platform desktop, mobile, and web UI for the [Aircraft Control Dashboard](https://github.com/li000592/aircraft-dashboard) backend (Raspberry Pi 4B / OpenWrt 25.12.7).

![CI](https://github.com/li000592/aircraft-dashboard-app/actions/workflows/ci.yml/badge.svg)
![Tauri](https://img.shields.io/badge/Tauri-v2-24C8DB?logo=tauri)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss)

## Features

- **Primary Flight Display (60fps Canvas)**: Exponentially damped horizon, speed/altitude tapes, V/S bar, heading strip, live GPS track, and colour-coded ARINC 429 32-bit word inspector.
- **Event-Driven UCI Controls**: Optimistic updates keyed by `req_id`, confirmed via `uci_updated` WebSocket snapshots, rolled back with toast feedback on `uci_ack` failure or timeout.
- **End-to-End Type Contract**: Runtime Zod schemas locked to generated TypeScript types synced from the backend repo's `contracts/` directory.
- **Unified Light & Dark Cockpit Theme**: Material 3 / Google Home tonal design tokens (`--ds-*`) shared across every component and the Canvas PFD.
- **Design Source**: [Google Stitch project](https://stitch.google.com/projects/6382685148584383377)

## Quick Start

```bash
pnpm install
pnpm dev:sim      # Standalone demo mode (10Hz simulated telemetry)
pnpm dev:local    # Connect to local backend (http://127.0.0.1:3000)
pnpm dev:pi       # Connect to Raspberry Pi (https://192.168.1.1:3000)
pnpm tauri:dev    # Launch native Tauri v2 desktop app
```

## Building the App

### Web SPA (static assets for OpenWrt)
```bash
pnpm build        # tsc --noEmit && vite build -> dist/
```

### Desktop App (Tauri v2)
Prerequisites: [Rust](https://rustup.rs/) `1.86+` and platform Tauri prerequisites (Xcode Command Line Tools on macOS; WebView2 on Windows; `libwebkit2gtk-4.1-dev` on Linux).

```bash
# Build native installer / bundle for the current platform
pnpm tauri build

# Apple Silicon macOS .dmg specifically (matches GitHub Release workflow)
pnpm tauri build --target aarch64-apple-darwin --bundles dmg
```

Output is written under `src-tauri/target/release/bundle/`. On macOS, unsigned builds require **System Settings → Privacy & Security → Open Anyway** on first launch.

Prebuilt macOS `.dmg` releases are also published automatically on `v*` tags under [GitHub Releases](https://github.com/li000592/aircraft-dashboard-app/releases).

## Tests & Verification

```bash
pnpm lint             # vp lint (oxlint)
npx vp test run       # Unit tests (Vitest built into Vite+)
pnpm test:e2e         # Playwright E2E smoke test + screenshots in .guardrails/evidence/
pnpm verify:doctor    # Check harness health & feature map
```

## Syncing Backend Contracts

Generated TypeScript types live in `src/generated/` and are exported via `ts-rs` from `li000592/aircraft-dashboard` into `contracts/`.

```bash
./scripts/sync-contracts.sh          # copy from ../aircraft-dashboard/contracts
./scripts/sync-contracts.sh --check  # verify no drift
```

## License

MIT
