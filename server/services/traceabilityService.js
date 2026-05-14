import crypto from 'node:crypto';
import { z } from 'zod';
import {
  appendShipmentState,
  attachDocumentState,
  registerProductState,
  transferOwnershipState
} from '../../chaincode/traceability-contract.js';
import { config } from '../config.js';
import { HttpError } from '../lib/http.js';
import { evaluateTransaction } from './aiValidation.js';
import { appendTransaction, createTransaction, verifyLedger } from './ledger.js';

const productSchema = z.object({
  name: z.string().min(2),
  sku: z.string().min(2),
  batchId: z.string().min(2),
  origin: z.string().min(2),
  ownerOrg: z.string().optional(),
  expectedRoute: z.array(z.string()).default([]),
  temperatureMin: z.coerce.number().default(2),
  temperatureMax: z.coerce.number().default(8),
  valueUsd: z.coerce.number().nonnegative().default(0),
  metadata: z.record(z.any()).default({}),
  documentCid: z.string().optional()
});

const shipmentSchema = z.object({
  location: z.string().min(2),
  temperatureC: z.coerce.number(),
  status: z.string().default('In Transit'),
  timestamp: z.string().optional(),
  notes: z.string().optional()
});

const transferSchema = z.object({
  toOrg: z.string().min(2),
  location: z.string().optional(),
  status: z.string().optional(),
  notes: z.string().optional()
});

export class TraceabilityService {
  constructor(database) {
    this.database = database;
  }

  async overview() {
    const data = await this.database.read();
    const ledger = verifyLedger(data.blocks);
    const riskCounts = countBy(data.transactions, 'riskLevel');
    const activeAlerts = data.aiAlerts.filter((alert) => !alert.resolved).length;

    return {
      products: data.products.length,
      transactions: data.transactions.length,
      documents: data.documents.length,
      activeAlerts,
      ledger,
      riskCounts,
      latestTransactions: data.transactions.slice(-8).reverse(),
      latestProducts: data.products.slice(-6).reverse(),
      notifications: data.notifications.slice(-5).reverse()
    };
  }

  async listProducts() {
    const data = await this.database.read();
    return data.products;
  }

  async getProduct(id) {
    const data = await this.database.read();
    const product = data.products.find((item) => item.id === id);
    if (!product) {
      throw new HttpError(404, 'Product not found.');
    }
    return product;
  }

  async registerProduct(input, actor) {
    const parsed = productSchema.parse(input);
    const id = `prd_${crypto.randomUUID()}`;

    return this.database.update((data) => {
      const payload = {
        ...parsed,
        id,
        eventId: `evt_${crypto.randomUUID()}`
      };
      const aiResult = evaluateTransaction({ type: 'REGISTER_PRODUCT', payload });
      const product = registerProductState(payload, actor);
      const transaction = createTransaction({
        type: 'REGISTER_PRODUCT',
        productId: product.id,
        actor,
        payload,
        aiResult,
        secret: config.jwtSecret
      });

      data.products.push(product);
      appendTransaction(data, transaction);
      addAlertIfNeeded(data, transaction, product);
      return { product, transaction, ai: aiResult };
    });
  }

  async addShipment(productId, input, actor) {
    const parsed = shipmentSchema.parse(input);
    return this.database.update((data) => {
      const index = data.products.findIndex((item) => item.id === productId);
      if (index < 0) {
        throw new HttpError(404, 'Product not found.');
      }

      const product = data.products[index];
      const payload = {
        ...parsed,
        eventId: `evt_${crypto.randomUUID()}`
      };
      const aiResult = evaluateTransaction({
        type: 'SHIPMENT_CHECKPOINT',
        payload,
        product,
        history: product.events
      });
      const updatedProduct = appendShipmentState(product, payload, actor);
      const transaction = createTransaction({
        type: 'SHIPMENT_CHECKPOINT',
        productId,
        actor,
        payload,
        aiResult,
        secret: config.jwtSecret
      });

      data.products[index] = updatedProduct;
      appendTransaction(data, transaction);
      addAlertIfNeeded(data, transaction, updatedProduct);
      return { product: updatedProduct, transaction, ai: aiResult };
    });
  }

  async transferOwnership(productId, input, actor) {
    const parsed = transferSchema.parse(input);
    return this.database.update((data) => {
      const index = data.products.findIndex((item) => item.id === productId);
      if (index < 0) {
        throw new HttpError(404, 'Product not found.');
      }

      const product = data.products[index];
      const payload = {
        ...parsed,
        eventId: `evt_${crypto.randomUUID()}`
      };
      const aiResult = evaluateTransaction({
        type: 'TRANSFER_OWNERSHIP',
        payload,
        product,
        history: product.events
      });

      if (!aiResult.approved) {
        throw new HttpError(422, 'AI validation blocked this transaction.', aiResult);
      }

      const updatedProduct = transferOwnershipState(product, payload, actor);
      const transaction = createTransaction({
        type: 'TRANSFER_OWNERSHIP',
        productId,
        actor,
        payload,
        aiResult,
        secret: config.jwtSecret
      });

      data.products[index] = updatedProduct;
      appendTransaction(data, transaction);
      addAlertIfNeeded(data, transaction, updatedProduct);
      return { product: updatedProduct, transaction, ai: aiResult };
    });
  }

  async attachDocument(productId, document, actor) {
    return this.database.update((data) => {
      const index = data.products.findIndex((item) => item.id === productId);
      if (index < 0) {
        throw new HttpError(404, 'Product not found.');
      }

      const product = data.products[index];
      const record = {
        id: `doc_${crypto.randomUUID()}`,
        ...document,
        productId,
        actorUserId: actor.id,
        actorOrg: actor.org,
        eventId: `evt_${crypto.randomUUID()}`
      };
      const aiResult = evaluateTransaction({
        type: 'DOCUMENT_ATTESTED',
        payload: record,
        product,
        history: product.events
      });
      const updatedProduct = attachDocumentState(product, record);
      const transaction = createTransaction({
        type: 'DOCUMENT_ATTESTED',
        productId,
        actor,
        payload: record,
        aiResult,
        secret: config.jwtSecret
      });

      data.documents.push(record);
      data.products[index] = updatedProduct;
      appendTransaction(data, transaction);
      return { document: record, product: updatedProduct, transaction, ai: aiResult };
    });
  }

  async validate(type, productId, payload = {}) {
    const data = await this.database.read();
    const product = data.products.find((item) => item.id === productId);
    return evaluateTransaction({
      type,
      payload,
      product,
      history: product?.events || []
    });
  }

  async listTransactions() {
    const data = await this.database.read();
    return data.transactions.slice().reverse();
  }

  async ledgerStatus() {
    const data = await this.database.read();
    return {
      ...verifyLedger(data.blocks),
      height: data.blocks.length,
      latestBlock: data.blocks[data.blocks.length - 1]
    };
  }

  async listAlerts() {
    const data = await this.database.read();
    return data.aiAlerts.slice().reverse();
  }

  async listDocuments() {
    const data = await this.database.read();
    return data.documents.slice().reverse();
  }
}

function addAlertIfNeeded(data, transaction, product) {
  if (!['medium', 'high', 'critical'].includes(transaction.riskLevel)) {
    return;
  }

  data.aiAlerts.push({
    id: `alt_${crypto.randomUUID()}`,
    transactionId: transaction.id,
    productId: product.id,
    productName: product.name,
    riskScore: transaction.riskScore,
    riskLevel: transaction.riskLevel,
    findings: transaction.aiFindings,
    resolved: false,
    createdAt: transaction.timestamp
  });
}

function countBy(items, key) {
  return items.reduce((acc, item) => {
    const value = item[key] || 'unknown';
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}
