import crypto from 'node:crypto';
import { sha256, signPayload } from '../lib/crypto.js';

export function createTransaction({ type, productId, actor, payload, aiResult, secret }) {
  const timestamp = new Date().toISOString();
  const base = {
    id: crypto.randomUUID(),
    type,
    productId,
    actorUserId: actor.id,
    actorOrg: actor.org,
    payload,
    riskScore: aiResult.riskScore,
    riskLevel: aiResult.riskLevel,
    aiFindings: aiResult.findings,
    timestamp
  };
  return {
    ...base,
    signature: signPayload(base, secret)
  };
}

export function appendTransaction(data, transaction) {
  const previous = data.blocks[data.blocks.length - 1];
  const block = {
    index: previous.index + 1,
    timestamp: new Date().toISOString(),
    previousHash: previous.hash,
    transactions: [{ ...transaction }],
    nonce: 0
  };
  block.hash = sha256(block);
  transaction.blockHash = block.hash;
  data.transactions.push(transaction);
  data.blocks.push(block);
  return transaction;
}

export function verifyLedger(blocks) {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    return { valid: false, reason: 'Ledger has no blocks.' };
  }

  for (let index = 0; index < blocks.length; index += 1) {
    const block = blocks[index];
    const { hash, ...withoutHash } = block;
    const computedHash = sha256(withoutHash);
    if (computedHash !== hash) {
      return { valid: false, reason: `Block ${index} hash mismatch.` };
    }

    if (index > 0 && block.previousHash !== blocks[index - 1].hash) {
      return { valid: false, reason: `Block ${index} previous hash mismatch.` };
    }
  }

  return { valid: true, reason: 'Ledger chain hashes are valid.' };
}
