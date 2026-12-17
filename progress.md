# Project: Pinlon POS test app

## Stack and commands

React, TypeScript, Vite. Run with `npm run dev -- --host 127.0.0.1` or use the workspace Compose POS service. Build with `npm run build`.

## 2026-12-17 — POS code formats

- Added QR and Code 128 views to the customer POS card. Both request backend-rendered images by the same issued token UUID and use the server expiry.
- Kept the active code available across terminal pages and hid it after expiry or successful use. POS scan secrets are omitted from issuance history.
- `npm run build` — PASS. Vite reports the existing chunk-size warning.
- `VITE_TENANT_HOST_TEMPLATE='http://{id}.localhost' npm run build && node /private/tmp/pinlon-pos-browser.mjs` — PASS with fixture API responses. Checked one issuance, QR and Code 128, a failed request and retry, shared expiry, and hiding expired codes. Stopped the loopback server.
- Physical barcode scanner and receipt scan reliability remain unverified.

## 2026-12-17 — Camera scanning for customer POS codes

- Enabled the shared lookup, earn and redeem scanner to read QR and Code 128 from a single camera feed. Barcode detection uses the browser's native Code 128 support. The QR library, manual input and reward QR scanning keep their existing paths.
- `node --test tests/code128.test.ts` — PASS, three tests for format support, exact case-sensitive input and unrelated barcode rejection. `npm run build` and `git diff --check` — PASS.
- `VITE_TENANT_HOST_TEMPLATE='http://{id}.localhost' npm run build && node /private/tmp/pinlon-pos-native-camera.mjs` — PASS. Headless Chrome decoded backend-generated Code 128 and QR from a synthetic camera feed. Lookup, earn and redeem forwarded the exact token to fixture endpoints. Verified denied camera permission, invalid and valid image uploads, and camera stream cleanup. Physical camera and receipt scans remain unverified.

## 2026-12-17 — POS format selector visibility

- Show QR and Barcode before issuing a POS code and honor the selected format. If issuance lacks a token UUID, explain barcode unavailability and let the customer display the same token as QR.
- `node --test tests/code128.test.ts` (3 passed), `npm run build` and `git diff --check` passed. `node /private/tmp/pinlon-pos-format-visibility.mjs` passed against the built app with current and older API responses, including one issuance and shared expiry.
- Unauthenticated curl on Pinlon UAT returned 401 for customer profile and 404 for the POS image routes. Authenticated UAT issuance and the Netlify release remain unverified.
