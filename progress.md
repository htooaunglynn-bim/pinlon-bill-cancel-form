# Project: Pinlon POS test app

## Stack and commands

React, TypeScript, Vite. Run with `npm run dev -- --host 127.0.0.1` or use the workspace Compose POS service. Build with `npm run build`.

## 2026-12-17 — POS code formats

- Added QR and Code 128 views to the customer POS card. Both request backend-rendered images by the same issued token UUID and use the server expiry.
- Kept the active code available across terminal pages and hid it after expiry or successful use. POS scan secrets are omitted from issuance history.
- `npm run build` — PASS. Vite reports the existing chunk-size warning.
- `VITE_TENANT_HOST_TEMPLATE='http://{id}.localhost' npm run build && node /private/tmp/pinlon-pos-browser.mjs` — PASS with fixture API responses. Checked one issuance, QR and Code 128, a failed request and retry, shared expiry, and hiding expired codes. Stopped the loopback server.
- Physical barcode scanner and receipt scan reliability remain unverified.
