import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import { asyncHandler, HttpError } from '../lib/http.js';
import { authenticate, requireRole } from '../middleware/auth.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const validationSchema = z.object({
  type: z.string().min(2),
  productId: z.string().optional(),
  payload: z.record(z.any()).default({})
});

export function apiRouter({ database, traceability, ipfs }) {
  const router = express.Router();
  const auth = authenticate(database);

  router.get('/health', asyncHandler(async (req, res) => {
    const ledger = await traceability.ledgerStatus();
    res.json({
      ok: true,
      service: 'ai-blockchain-traceability',
      ledger
    });
  }));

  router.use(auth);

  router.get('/overview', asyncHandler(async (req, res) => {
    res.json(await traceability.overview());
  }));

  router.get('/users', requireRole('admin', 'auditor'), asyncHandler(async (req, res) => {
    const data = await database.read();
    res.json({
      users: data.users.map(({ passwordHash, ...user }) => user)
    });
  }));

  router.get('/products', asyncHandler(async (req, res) => {
    res.json({ products: await traceability.listProducts() });
  }));

  router.post('/products', requireRole('admin', 'producer'), asyncHandler(async (req, res) => {
    const result = await traceability.registerProduct(req.body, req.user);
    res.status(201).json(result);
  }));

  router.get('/products/:id', asyncHandler(async (req, res) => {
    res.json({ product: await traceability.getProduct(req.params.id) });
  }));

  router.get('/products/:id/history', asyncHandler(async (req, res) => {
    const product = await traceability.getProduct(req.params.id);
    res.json({ events: product.events });
  }));

  router.post('/products/:id/events', requireRole('admin', 'producer', 'logistics'), asyncHandler(async (req, res) => {
    const result = await traceability.addShipment(req.params.id, req.body, req.user);
    res.status(201).json(result);
  }));

  router.post('/products/:id/transfer', requireRole('admin', 'producer', 'logistics'), asyncHandler(async (req, res) => {
    const result = await traceability.transferOwnership(req.params.id, req.body, req.user);
    res.status(201).json(result);
  }));

  router.post('/products/:id/documents', requireRole('admin', 'producer', 'logistics'), upload.single('file'), asyncHandler(async (req, res) => {
    if (!req.file) {
      throw new HttpError(400, 'Upload a file in the "file" form field.');
    }

    const ipfsRecord = await ipfs.add(req.file.buffer, {
      originalName: req.file.originalname,
      mimeType: req.file.mimetype
    });
    const result = await traceability.attachDocument(
      req.params.id,
      {
        ...ipfsRecord,
        fileName: req.file.originalname,
        mimeType: req.file.mimetype,
        kind: req.body.kind || 'supporting-document',
        notes: req.body.notes || ''
      },
      req.user
    );

    res.status(201).json(result);
  }));

  router.get('/documents', asyncHandler(async (req, res) => {
    res.json({ documents: await traceability.listDocuments() });
  }));

  router.get('/documents/:cid', asyncHandler(async (req, res) => {
    const data = await database.read();
    const document = data.documents.find((item) => item.cid === req.params.cid);
    if (!document) {
      throw new HttpError(404, 'Document hash not found.');
    }

    const buffer = await ipfs.read(req.params.cid);
    res.setHeader('Content-Type', document.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${document.fileName || document.cid}"`);
    res.send(buffer);
  }));

  router.get('/transactions', asyncHandler(async (req, res) => {
    res.json({ transactions: await traceability.listTransactions() });
  }));

  router.get('/audit/ledger', requireRole('admin', 'auditor'), asyncHandler(async (req, res) => {
    res.json(await traceability.ledgerStatus());
  }));

  router.post('/ai/validate', asyncHandler(async (req, res) => {
    const parsed = validationSchema.parse(req.body);
    res.json(await traceability.validate(parsed.type, parsed.productId, parsed.payload));
  }));

  router.get('/ai/alerts', asyncHandler(async (req, res) => {
    res.json({ alerts: await traceability.listAlerts() });
  }));

  return router;
}
