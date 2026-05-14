# AI-Powered Blockchain Traceability System

A runnable full-stack project built from `AI_Blockchain_Traceability_Roadmap.docx`. It includes a Node.js/Express API, local Fabric-style immutable ledger, IPFS-style content-addressed document storage, AI risk validation rules, JWT/RBAC security, and a React dashboard.

## What Is Included

- Product registration, shipment checkpoints, ownership transfer, and product history.
- Immutable block ledger with hash-chain verification.
- Local Hyperledger Fabric gateway adapter shape in `server/services/fabricGateway.js`.
- Smart-contract style state transitions in `chaincode/traceability-contract.js`.
- IPFS-style document hashing and retrieval through `server/services/ipfsStore.js`.
- AI validation engine for route, temperature, timestamp, and ownership anomalies.
- JWT login and role checks for admin, producer, logistics, and auditor users.
- React operator dashboard with metrics, workflow forms, risk charts, alerts, and ledger audit.
- API tests, Dockerfile, Compose file, Kubernetes manifests, and implementation docs.

## Quick Start

```bash
npm install
npm run seed
npm run dev
```

Open the dashboard at `http://localhost:5173`.

Demo users:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@trace.local` | `admin12345` |
| Producer | `producer@trace.local` | `producer123` |
| Logistics | `logistics@trace.local` | `logistics123` |
| Auditor | `auditor@trace.local` | `auditor123` |

The API runs on `http://localhost:4000`.

## Verification

```bash
npm test
npm run build
npm start
```

Health check:

```bash
curl http://localhost:4000/api/health
```

## Project Structure

```text
server/
  app.js                    Express app factory
  routes/                   REST API modules
  services/                 Ledger, AI, IPFS, DB, Fabric gateway
  data/seed.js              Demo users and product data
chaincode/
  traceability-contract.js  Smart-contract style state functions
client/
  src/                      React dashboard
docs/
  api.md                    Endpoint reference
  architecture.md           System architecture
  deployment.md             Docker/Kubernetes guide
k8s/
  deployment.yaml
  service.yaml
  configmap.yaml
```

## Roadmap Mapping

This implementation is intentionally runnable without local Fabric binaries, IPFS daemon, MongoDB, or Kubernetes. The API uses local adapters that preserve the same integration boundaries:

- `LocalFabricGateway` can be replaced by a real Hyperledger Fabric Gateway SDK client.
- `LocalIpfsStore` can be replaced by a remote IPFS client while keeping CIDs in ledger transactions.
- `JsonDatabase` can be replaced by MongoDB/CouchDB repositories.

That keeps the project usable immediately while matching the roadmap’s blockchain, IPFS, AI, security, dashboard, testing, and deployment deliverables.
