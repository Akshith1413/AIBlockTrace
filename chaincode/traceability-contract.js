export function registerProductState(payload, actor) {
  const now = new Date().toISOString();
  const product = {
    id: payload.id,
    name: payload.name,
    sku: payload.sku,
    batchId: payload.batchId,
    origin: payload.origin,
    ownerOrg: payload.ownerOrg || actor.org,
    status: payload.status || 'Registered',
    currentLocation: payload.origin,
    expectedRoute: payload.expectedRoute || [],
    temperatureMin: Number(payload.temperatureMin ?? 2),
    temperatureMax: Number(payload.temperatureMax ?? 8),
    valueUsd: Number(payload.valueUsd ?? 0),
    metadata: payload.metadata || {},
    documents: payload.documentCid ? [payload.documentCid] : [],
    events: [
      {
        id: payload.eventId,
        type: 'REGISTER_PRODUCT',
        location: payload.origin,
        actorOrg: actor.org,
        timestamp: now,
        notes: 'Product registered on ledger.'
      }
    ],
    createdAt: now,
    updatedAt: now
  };

  return product;
}

export function appendShipmentState(product, payload, actor) {
  const event = {
    id: payload.eventId,
    type: 'SHIPMENT_CHECKPOINT',
    location: payload.location,
    actorOrg: actor.org,
    timestamp: payload.timestamp || new Date().toISOString(),
    temperatureC: Number(payload.temperatureC),
    notes: payload.notes || ''
  };

  return {
    ...product,
    status: payload.status || product.status || 'In Transit',
    currentLocation: payload.location || product.currentLocation,
    events: [...product.events, event],
    updatedAt: new Date().toISOString()
  };
}

export function transferOwnershipState(product, payload, actor) {
  const event = {
    id: payload.eventId,
    type: 'TRANSFER_OWNERSHIP',
    location: payload.location || product.currentLocation,
    fromOrg: product.ownerOrg,
    toOrg: payload.toOrg,
    actorOrg: actor.org,
    timestamp: new Date().toISOString(),
    notes: payload.notes || ''
  };

  return {
    ...product,
    ownerOrg: payload.toOrg,
    status: payload.status || 'Ownership Transferred',
    events: [...product.events, event],
    updatedAt: new Date().toISOString()
  };
}

export function attachDocumentState(product, document) {
  const event = {
    id: document.eventId,
    type: 'DOCUMENT_ATTESTED',
    location: product.currentLocation,
    actorOrg: document.actorOrg,
    timestamp: new Date().toISOString(),
    cid: document.cid,
    notes: `Document hash ${document.cid} linked to product.`
  };

  return {
    ...product,
    documents: Array.from(new Set([...product.documents, document.cid])),
    events: [...product.events, event],
    updatedAt: new Date().toISOString()
  };
}
