# Deployment Guide

## Local Development

```bash
npm install
npm run seed
npm run dev
```

Frontend: `http://localhost:5173`

Backend: `http://localhost:4000`

## Production Build

```bash
npm run build
npm start
```

The Express server serves the built dashboard from `dist/client`.

## Docker

```bash
docker build -t ai-block-trace .
docker run --rm -p 4000:4000 -e JWT_SECRET=change-me ai-block-trace
```

Or:

```bash
docker compose up --build
```

## Kubernetes

```bash
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
```

The service exposes port `4000`. Put an ingress or load balancer in front of it for external traffic.

## Environment Variables

| Name | Purpose | Default |
| --- | --- | --- |
| `PORT` | API port | `4000` |
| `JWT_SECRET` | JWT and transaction signature secret | local development secret |
| `DATA_FILE` | JSON repository path | `server/data/db.json` |
| `STORAGE_DIR` | Content-addressed storage path | `server/storage` |
| `FABRIC_MODE` | Gateway mode marker | `local` |
| `CLIENT_ORIGIN` | Allowed CORS origin in development | `http://localhost:5173` |

## Production Hardening Checklist

- Use a long random `JWT_SECRET` from a secret manager.
- Mount persistent storage for `DATA_FILE` and `STORAGE_DIR`, or replace both with managed services.
- Configure HTTPS/TLS at ingress.
- Replace local adapters with Fabric Gateway SDK, IPFS node/pinning, and MongoDB/CouchDB.
- Add centralized logs, metrics, backups, and alerting.
