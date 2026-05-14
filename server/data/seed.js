import { hashPassword, sha256 } from '../lib/crypto.js';

export function createSeedData() {
  const now = new Date().toISOString();
  const users = [
    {
      id: 'usr_admin',
      name: 'Aisha Admin',
      email: 'admin@trace.local',
      passwordHash: hashPassword('admin12345', 'trace-admin-salt'),
      role: 'admin',
      org: 'TraceOps'
    },
    {
      id: 'usr_producer',
      name: 'Priya Producer',
      email: 'producer@trace.local',
      passwordHash: hashPassword('producer123', 'trace-producer-salt'),
      role: 'producer',
      org: 'FarmCo'
    },
    {
      id: 'usr_logistics',
      name: 'Liam Logistics',
      email: 'logistics@trace.local',
      passwordHash: hashPassword('logistics123', 'trace-logistics-salt'),
      role: 'logistics',
      org: 'ShipFast'
    },
    {
      id: 'usr_auditor',
      name: 'Anika Auditor',
      email: 'auditor@trace.local',
      passwordHash: hashPassword('auditor123', 'trace-auditor-salt'),
      role: 'auditor',
      org: 'AuditWorks'
    }
  ];

  const genesis = {
    index: 0,
    timestamp: now,
    previousHash: '0'.repeat(64),
    transactions: [],
    nonce: 0
  };
  genesis.hash = sha256(genesis);

  const product = {
    id: 'prd_green_tea_001',
    name: 'Organic Green Tea',
    sku: 'TEA-GRN-001',
    batchId: 'BATCH-2026-05-A',
    origin: 'Assam Farm Block 7',
    ownerOrg: 'FarmCo',
    status: 'In Transit',
    currentLocation: 'Kolkata Cold Hub',
    expectedRoute: ['Assam Farm Block 7', 'Kolkata Cold Hub', 'Mumbai Distribution Center'],
    temperatureMin: 2,
    temperatureMax: 8,
    valueUsd: 42000,
    metadata: {
      cropYear: '2026',
      certification: 'Organic'
    },
    documents: [],
    events: [
      {
        id: 'evt_seed_001',
        type: 'REGISTER_PRODUCT',
        location: 'Assam Farm Block 7',
        actorOrg: 'FarmCo',
        timestamp: now,
        notes: 'Initial seed product for dashboard demonstration.'
      },
      {
        id: 'evt_seed_002',
        type: 'SHIPMENT_CHECKPOINT',
        location: 'Kolkata Cold Hub',
        actorOrg: 'ShipFast',
        timestamp: now,
        temperatureC: 5.4,
        notes: 'Cold-chain checkpoint passed.'
      }
    ],
    createdAt: now,
    updatedAt: now
  };

  const seedTransaction = {
    id: 'txn_seed_001',
    type: 'REGISTER_PRODUCT',
    productId: product.id,
    actorUserId: 'usr_admin',
    actorOrg: 'TraceOps',
    payload: {
      name: product.name,
      sku: product.sku,
      batchId: product.batchId,
      origin: product.origin
    },
    riskScore: 6,
    riskLevel: 'low',
    aiFindings: ['Seeded product baseline looks consistent.'],
    signature: sha256(`${product.id}:${now}`),
    timestamp: now
  };

  const block = {
    index: 1,
    timestamp: now,
    previousHash: genesis.hash,
    transactions: [{ ...seedTransaction }],
    nonce: 0
  };
  block.hash = sha256(block);
  seedTransaction.blockHash = block.hash;

  return {
    version: 1,
    createdAt: now,
    updatedAt: now,
    users,
    products: [product],
    documents: [],
    transactions: [seedTransaction],
    aiAlerts: [],
    blocks: [genesis, block],
    notifications: [
      {
        id: 'ntf_seed_001',
        message: 'System initialized with local Fabric-style ledger.',
        level: 'info',
        createdAt: now,
        read: false
      }
    ]
  };
}
