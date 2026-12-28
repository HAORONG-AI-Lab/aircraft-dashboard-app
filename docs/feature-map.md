# Feature Map — Aircraft Dashboard App

> User-facing sitemap for verification and agent shared vocabulary.

## Environment
- **Dev command:** `pnpm dev:sim` (offline 10Hz demo) | `pnpm dev:local` (`http://127.0.0.1:3000`) | `pnpm dev:pi` (`https://192.168.1.1:3000`) | `pnpm tauri:dev`
- **Base URL:** `http://127.0.0.1:5173` (Vite dev) or `https://192.168.1.1:3000` (deployed SPA on Pi 4B)
- **Auth / seed state:** Public read-only access for `Overview`, `A429 PFD`, and `Design System`. Mutating controls and system tabs require JWT sign-in (`POST /api/auth/login`).
- **Parallel instances allowed?** Yes for `pnpm dev:sim`; avoid concurrent writes against the same live Raspberry Pi.

## Core User Flows

### 1. Overview Dashboard (`landing`)
- **Sub-features:** 4 telemetry `StatTile`s (OpenWrt host, SoC temp, Altitude/Speed, Cabin summary), Service Mesh Health list, Quick Cabin Control tiles.
- **How to get to it:** Default initial tab (`Overview` in sidebar).
- **Driving it (stable selectors / ARIA):** Sidebar button `Overview`; quick control buttons; top-right `Crew Sign In` button.
- **Gotchas:** Read-only when signed out — clicking cabin control tiles opens the Sign In modal.

### 2. A429 Primary Flight Display (`a429`)
- **Sub-features:** 60fps Canvas PFD, flight phase selector (`Takeoff`..`Approach`), Pause/Resume/Reset, Attitude & GPS track SVG, colour-coded ARINC 429 32-bit word table (`P` / `SSM` / `Data` / `SDI` / `Label`).
- **How to get to it:** Sidebar button `A429 PFD`.
- **Driving it (stable selectors / ARIA):** `role="tab"` phase buttons, `Pause`/`Resume`/`Reset` buttons.
- **Gotchas:** Telemetry comes from `useTelemetryStore` (throttled by `refreshHz`); Canvas PFD reads `--ds-*` CSS tokens dynamically for Light/Dark themes.

### 3. Cabin Lights & Climate (`cabin`)
- **Sub-features:** Scene presets (`Boarding`, `Cruise`, `Night`, `All Off`), filter (`All Zones` / `Lights` / `Climate`), brightness dimmer cards, HVAC temperature/mode/fan cards.
- **How to get to it:** Sidebar button `Lights & Climate` (requires sign-in).
- **Driving it (stable selectors / ARIA):** `role="switch"` toggles (`Toggle <name>`), range sliders, `Decrease temperature` / `Increase temperature` buttons.
- **Gotchas:** Uses optimistic updates keyed by `req_id`; confirmed by `uci_updated` WS event and rolled back on `uci_ack` failure or 5s timeout.

### 4. OpenWrt Network & UCI Settings (`network`, `settings`)
- **Sub-features:** Wi-Fi AP, LAN IPv4, DHCP pool, read-only Firewall zones table, theme/demo/`refreshHz` toggles, backend endpoint URL, draft-based UCI editor (`Discard` / `Save Changes`), live MQTT monitor/publisher.
- **How to get to it:** Sidebar buttons `Network` and `UCI & MQTT` (requires sign-in).
- **Driving it (stable selectors / ARIA):** Form controls use `TextField` / `Select`; explicit `Save Wi-Fi`, `Save LAN`, `Save DHCP`, `Save Changes`.
- **Gotchas:** Sensitive packages (`wireless`, `network`, `dhcp`, `firewall`, `system`) require `AuthUser` on the backend.

### 5. System Logs & Terminal (`logs`)
- **Sub-features:** Trigger encrypted log bundle generation (`aircraft/logs/request/local`), list `.log.gz.enc` bundles with `AES-256-GCM` badge, download binary encrypted bundles (`GET /api/logs/{filename}`), and inspect live logs, MQTT traffic, and allowlisted remote commands (`aircraft/cmd/exec/local`) inside a dark monospace terminal viewport.
- **How to get to it:** Sidebar button `Logs & Terminal` (requires sign-in).
- **Driving it (stable selectors / ARIA):** `Generate Encrypted Log`, `Refresh`, `Download .enc`, filter tabs (`All` / `Logs` / `MQTT` / `Cmd`), search input, quick command buttons (`uptime`, `uname -a`, `df -h`, `date`, `whoami`, `hostname`), command input form.
- **Gotchas:** Downloaded `.log.gz.enc` files stay encrypted in transit and on disk; decrypt offline with `log-collector --decrypt`.

## Native / IPC Boundaries (Tauri v2)
- `src-tauri/src/main.rs` currently wraps the SPA (`dist/`) with a minimal shell (`get_app_info`). All device/API communication flows over HTTPS/WSS to `dashboard-server`.
- Backend TypeScript contracts live in `src/generated/` (synced from `../aircraft-dashboard/contracts/` via `./scripts/sync-contracts.sh`).
