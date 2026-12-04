# TimeStarry Home

> 博学笃志，切问近思 — Minimalist Three.js personal gateway built with **Prismatic Fluted Aurora** shaders and the **System 01 Invisible Optical Grating** UI language.

## Highlights

- **Prismatic Fluted Aurora & 3D Starfield**: Custom GLSL cylindrical fluted-glass optical refraction + genuine 3D depth-parallax `THREE.Points` celestial vault.
- **1.5s Optical Lens Focus-In**: Zero loading-screen splash — aurora dispersion, 3D starfield camera dolly, and foreground typography settle smoothly into sharp focus.
- **Optical Grating UI Language**: Zero redundant horizontal dividers (the curved horizon arc acts as the sole divider), hover-coupled vertical aurora column & color temperature, desktop-only dual-layer optical cursor, and native grating contact micro-panel.
- **Config-Driven & Fork-Friendly**: All personal identity, links, palettes, contact info, legal footer, and interaction toggles live in one single file (`src/config/site.config.js`).
- **Mobile & Performance Ready**: Adaptive vertical flute pitch (`uRibs`) preventing moiré aliasing on phones, portrait horizon tuning (`uPortrait`), `100dvh` + safe-area insets, coarse-pointer DPR cap, hidden-tab GPU pause, and `prefers-reduced-motion` support.

## Project Structure

```text
├── .github/workflows/deploy.yml   # CI build check + atomic SSH release CD
├── public/sw.js                   # Optional self-unregistering cleanup SW for legacy PWA migration
├── src/
│   ├── config/
│   │   ├── site.config.js         # Active site configuration (edit this!)
│   │   └── site.config.example.js # Clean template for custom deployments
│   ├── scene/
│   │   ├── auroraScene.js         # Three.js renderer, 3D starfield, focus physics
│   │   └── shaders.js             # Fluted aurora + horizon + starfield GLSL
│   ├── styles/
│   │   └── grating.css            # Optical Grating UI & responsive styles
│   └── main.js                    # Config hydration & interaction bindings
├── index.html
└── vite.config.js                 # Build-time meta/title injection from site.config.js
```

## Quick Start

```bash
pnpm install
pnpm dev      # Local dev server (LAN-accessible for phone testing)
pnpm build    # Build production static bundle to dist/
pnpm preview  # Preview dist/ locally
```

## Customization

Edit [`src/config/site.config.js`](src/config/site.config.js) (or copy from `src/config/site.config.example.js`):

- `meta`: HTML `lang`, `<title>`, `<meta name="description">`, `themeColor`
- `brand`: Main display `title` and `motto`
- `portals`: Ordered gateway channels (`type: 'link'` or `'contact'`), each with its own normalized RGB `palette` for live aurora focus coupling
- `contact`: Email address and grating panel copy/mailto labels
- `footer`: Copyright text and optional ICP / legal links
- `features`: Toggles for `customCursor`, `disableContextMenu`, `disableDevtoolsShortcuts`, `disableLinkDrag`, and `unregisterLegacyServiceWorker`
- `scene`: `introDuration`, `ribPitchPx`, and desktop/mobile star counts

## Standard CI/CD Deployment

Pushes to `main` automatically run `.github/workflows/deploy.yml`:

1. **Build**: `pnpm install --frozen-lockfile && pnpm build`, verify `dist/index.html`, and archive `dist/` as `release.tar.gz`.
2. **Atomic Release Deploy**: Uploads the tarball over SSH, extracts to `${DEPLOY_DIR}/releases/<timestamp>-<sha>`, atomically swaps `${DEPLOY_DIR}/index`, retains the latest 5 releases for instant rollback, and cleans temporary files.

### Required GitHub Repository Secrets

Configure these under **Settings → Secrets and variables → Actions**:

| Secret | Description |
| :--- | :--- |
| `SSH_HOST` | Server hostname or IP |
| `SSH_PORT` | SSH port (e.g. `22` or custom port) |
| `SSH_USER` | SSH login user with deploy permission |
| `SSH_KEY` | Dedicated Ed25519 private key authorized on the server |
| `DEPLOY_DIR` | Site parent directory containing `index/` and `releases/` |

### Instant Rollback on Server

```bash
# List retained releases
ls -lt "$DEPLOY_DIR/releases"

# Roll back to a previous release directory
sudo rm -rf "$DEPLOY_DIR/index.next" && \
sudo cp -a "$DEPLOY_DIR/releases/<RELEASE_ID>" "$DEPLOY_DIR/index.next" && \
sudo mv "$DEPLOY_DIR/index" "$DEPLOY_DIR/index.prev" && \
sudo mv "$DEPLOY_DIR/index.next" "$DEPLOY_DIR/index" && \
sudo rm -rf "$DEPLOY_DIR/index.prev"
```

## License

[MIT](LICENSE)
