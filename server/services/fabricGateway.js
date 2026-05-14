import { TraceabilityService } from './traceabilityService.js';

export class LocalFabricGateway {
  constructor(database) {
    this.traceability = new TraceabilityService(database);
  }

  async submitTransaction(name, args, actor) {
    if (name === 'RegisterProduct') {
      return this.traceability.registerProduct(args, actor);
    }
    if (name === 'AddShipmentCheckpoint') {
      return this.traceability.addShipment(args.productId, args.payload, actor);
    }
    if (name === 'TransferOwnership') {
      return this.traceability.transferOwnership(args.productId, args.payload, actor);
    }
    throw new Error(`Unsupported local Fabric transaction: ${name}`);
  }

  async evaluateTransaction(name, args = {}) {
    if (name === 'ReadProduct') {
      return this.traceability.getProduct(args.productId);
    }
    if (name === 'VerifyLedger') {
      return this.traceability.ledgerStatus();
    }
    throw new Error(`Unsupported local Fabric query: ${name}`);
  }
}
