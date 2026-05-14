import crypto from 'node:crypto';

export function sha256(input) {
  const data = typeof input === 'string' || Buffer.isBuffer(input)
    ? input
    : stableStringify(input);
  return crypto.createHash('sha256').update(data).digest('hex');
}

export function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => {
      return `${JSON.stringify(key)}:${stableStringify(value[key])}`;
    }).join(',')}}`;
  }

  return JSON.stringify(value);
}

export function signPayload(payload, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(stableStringify(payload))
    .digest('hex');
}

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  const candidate = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(key, 'hex');
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

export function makeCid(buffer) {
  const digest = sha256(buffer);
  return `bafy-local-${digest.slice(0, 46)}`;
}
