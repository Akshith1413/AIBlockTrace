import fs from 'node:fs/promises';
import path from 'node:path';
import { makeCid, sha256 } from '../lib/crypto.js';

export class LocalIpfsStore {
  constructor(storageDir) {
    this.storageDir = storageDir;
  }

  async init() {
    await fs.mkdir(this.storageDir, { recursive: true });
  }

  async add(buffer, metadata = {}) {
    const cid = makeCid(buffer);
    const filePath = path.join(this.storageDir, cid);
    await fs.writeFile(filePath, buffer);
    return {
      cid,
      size: buffer.length,
      sha256: sha256(buffer),
      storedAt: new Date().toISOString(),
      metadata
    };
  }

  async read(cid) {
    const filePath = path.join(this.storageDir, cid);
    return fs.readFile(filePath);
  }
}
