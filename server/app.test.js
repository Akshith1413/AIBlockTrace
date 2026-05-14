import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app.js';

let app;
let tempDir;
let token;

beforeEach(async () => {
  process.env.NODE_ENV = 'test';
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'trace-ai-'));
  app = await createApp({
    dataFile: path.join(tempDir, 'db.json'),
    storageDir: path.join(tempDir, 'storage')
  });

  const login = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@trace.local', password: 'admin12345' })
    .expect(200);
  token = login.body.token;
});

afterEach(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

describe('traceability API', () => {
  it('authenticates seeded users and protects private APIs', async () => {
    await request(app).get('/api/products').expect(401);

    const response = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.products.length).toBeGreaterThan(0);
  });

  it('registers a product and commits a valid ledger block', async () => {
    const created = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Cold Chain Vaccine Kit',
        sku: 'VAC-COLD-100',
        batchId: 'VAC-2026-05',
        origin: 'Hyderabad Lab',
        expectedRoute: ['Hyderabad Lab', 'Bengaluru Hub'],
        temperatureMin: 2,
        temperatureMax: 8,
        valueUsd: 76000
      })
      .expect(201);

    expect(created.body.product.id).toMatch(/^prd_/);
    expect(created.body.transaction.blockHash).toBeTruthy();

    const ledger = await request(app)
      .get('/api/audit/ledger')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(ledger.body.valid).toBe(true);
    expect(ledger.body.height).toBeGreaterThan(1);
  });

  it('flags anomalous shipment checkpoints with AI alerts', async () => {
    const products = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const productId = products.body.products[0].id;

    const checkpoint = await request(app)
      .post(`/api/products/${productId}/events`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        location: 'Unexpected Border Yard',
        temperatureC: 22.5,
        status: 'Exception',
        notes: 'Temperature excursion detected.'
      })
      .expect(201);

    expect(checkpoint.body.ai.riskLevel).toBe('high');

    const alerts = await request(app)
      .get('/api/ai/alerts')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(alerts.body.alerts.length).toBe(1);
    expect(alerts.body.alerts[0].findings.join(' ')).toContain('outside configured range');
  });

  it('stores uploaded documents by deterministic content hash', async () => {
    const products = await request(app)
      .get('/api/products')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    const productId = products.body.products[0].id;

    const upload = await request(app)
      .post(`/api/products/${productId}/documents`)
      .set('Authorization', `Bearer ${token}`)
      .field('kind', 'quality-certificate')
      .attach('file', Buffer.from('certificate:v1'), 'certificate.txt')
      .expect(201);

    expect(upload.body.document.cid).toMatch(/^bafy-local-/);

    await request(app)
      .get(`/api/documents/${upload.body.document.cid}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect('certificate:v1');
  });
});
