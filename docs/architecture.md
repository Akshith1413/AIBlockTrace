# Architecture

## Layers

```mermaid
flowchart LR
  UI[React Dashboard] --> API[Express REST API]
  API --> Auth[JWT + RBAC]
  API --> AI[AI Validation Engine]
  API --> Gateway[Local Fabric Gateway]
  Gateway --> Contract[Traceability Contract]
  Contract --> Ledger[Hash-Chain Ledger]
  API --> IPFS[Local IPFS-style Store]
  API --> DB[JSON Repository]
```

## Backend Responsibilities

- `server/app.js` wires security middleware, routes, persistence, ledger, and static serving.
- `server/routes/api.js` exposes product, shipment, transfer, document, AI, and audit workflows.
- `server/services/traceabilityService.js` coordinates validation, state updates, and ledger commits.
- `server/services/ledger.js` creates signed transactions and validates block hashes.
- `server/services/aiValidation.js` provides deterministic anomaly detection and risk scoring.
- `server/services/ipfsStore.js` writes uploaded bytes by content hash and returns CID-like IDs.
- `chaincode/traceability-contract.js` contains smart-contract style state transitions.

## Security Model

- Login issues an 8-hour JWT.
- API routes require bearer authentication after `/api/health` and `/api/auth/login`.
- Mutating workflows require role checks:
  - Product registration: `admin`, `producer`
  - Shipment checkpoints: `admin`, `producer`, `logistics`
  - Ownership transfer: `admin`, `producer`, `logistics`
  - Ledger audit: `admin`, `auditor`

## Ledger Model

Each transaction includes:

- Transaction ID, type, product ID, actor user/org, payload, timestamp.
- AI risk score, risk level, and findings.
- HMAC signature over canonical transaction data.
- `blockHash` referencing the committed block.

Each block includes:

- Sequential index, previous hash, timestamp, nonce, transactions, and hash.
- Verification recomputes every block hash and previous-hash link.

## Production Upgrade Path

- Replace `JsonDatabase` with MongoDB or CouchDB repositories.
- Replace `LocalFabricGateway` with Hyperledger Fabric Gateway SDK calls.
- Replace `LocalIpfsStore` with an IPFS HTTP client or managed pinning service.
- Configure TLS, external secrets, persistent volumes, and observability in Kubernetes.
