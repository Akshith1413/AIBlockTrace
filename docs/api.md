# API Reference

Base URL: `http://localhost:4000`

## Authentication

### POST `/api/auth/login`

```json
{
  "email": "admin@trace.local",
  "password": "admin12345"
}
```

Returns a JWT and public user profile.

### GET `/api/auth/me`

Requires `Authorization: Bearer <token>`.

## Health and Overview

### GET `/api/health`

Public health endpoint with ledger verification status.

### GET `/api/overview`

Authenticated dashboard summary: products, transactions, documents, alerts, risk counts, latest activity.

## Products

### GET `/api/products`

Lists products with current state, documents, and lifecycle events.

### POST `/api/products`

Roles: `admin`, `producer`.

```json
{
  "name": "Cold Chain Vaccine Kit",
  "sku": "VAC-COLD-100",
  "batchId": "VAC-2026-05",
  "origin": "Hyderabad Lab",
  "expectedRoute": ["Hyderabad Lab", "Bengaluru Hub"],
  "temperatureMin": 2,
  "temperatureMax": 8,
  "valueUsd": 76000
}
```

### GET `/api/products/:id`

Reads one product.

### GET `/api/products/:id/history`

Reads product lifecycle events.

### POST `/api/products/:id/events`

Roles: `admin`, `producer`, `logistics`.

```json
{
  "location": "Bengaluru Hub",
  "temperatureC": 5.5,
  "status": "In Transit",
  "notes": "Checkpoint passed"
}
```

### POST `/api/products/:id/transfer`

Roles: `admin`, `producer`, `logistics`.

```json
{
  "toOrg": "RetailCo",
  "location": "Mumbai Distribution Center",
  "notes": "Ownership accepted"
}
```

## Documents

### POST `/api/products/:id/documents`

Roles: `admin`, `producer`, `logistics`.

Multipart fields:

- `file`: uploaded document
- `kind`: document type
- `notes`: optional notes

Returns a CID-like content hash and ledger transaction.

### GET `/api/documents`

Lists linked document records.

### GET `/api/documents/:cid`

Downloads the stored content by hash.

## AI and Audit

### POST `/api/ai/validate`

Runs validation without committing a transaction.

```json
{
  "type": "SHIPMENT_CHECKPOINT",
  "productId": "prd_green_tea_001",
  "payload": {
    "location": "Unexpected Yard",
    "temperatureC": 22
  }
}
```

### GET `/api/ai/alerts`

Lists medium, high, and critical risk alerts.

### GET `/api/transactions`

Lists ledger transactions newest first.

### GET `/api/audit/ledger`

Roles: `admin`, `auditor`.

Returns hash-chain validity, height, and latest block.
