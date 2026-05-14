# Testing Report

Date: 2026-05-14

## Automated Tests

Command:

```bash
npm test
```

Result: Passed.

Coverage exercised:

- JWT login with seeded users.
- Protected API access without a bearer token.
- Product registration and ledger block commit.
- Ledger hash-chain verification.
- AI alert creation for an anomalous shipment checkpoint.
- Content-addressed document upload and retrieval.

## Production Build

Command:

```bash
npm run build
```

Result: Passed.

Note: Vite emitted a bundle-size warning for the dashboard JavaScript because charting and icon libraries are included in the main bundle. This does not block runtime. Code splitting can be added later if the dashboard grows.

## Live Runtime Checks

Server:

```bash
npm start
```

Result: Running at `http://localhost:4000`.

HTTP checks passed:

- `GET /api/health` returned `ok: true`.
- Ledger verification returned `valid: true`.
- `POST /api/auth/login` succeeded for `admin@trace.local`.
- `GET /api/overview` returned seeded product and transaction counts.
- `GET /` served the built React dashboard HTML.

## Browser Render Check

Tool: Playwright with system Chrome.

Viewports:

- Desktop: 1440 x 900
- Mobile: 390 x 844

Result: Passed.

Checks:

- Login screen rendered.
- Demo admin login opened the dashboard.
- Dashboard heading rendered.
- Four overview metrics rendered.
- No browser console errors or page errors were reported.
