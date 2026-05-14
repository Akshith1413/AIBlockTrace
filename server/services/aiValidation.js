const routeRisk = {
  low: 12,
  medium: 25,
  high: 40
};

export function evaluateTransaction({ type, payload = {}, product, history = [] }) {
  const findings = [];
  let score = 4;

  if (!type) {
    findings.push('Transaction type is missing.');
    score += 35;
  }

  if (type === 'REGISTER_PRODUCT') {
    for (const field of ['name', 'sku', 'batchId', 'origin']) {
      if (!payload[field]) {
        findings.push(`Required product field missing: ${field}.`);
        score += 15;
      }
    }

    if (payload.valueUsd && Number(payload.valueUsd) > 100000 && !payload.documentCid) {
      findings.push('High-value product registration has no supporting document hash.');
      score += 22;
    }
  }

  if (type === 'SHIPMENT_CHECKPOINT') {
    if (!product) {
      findings.push('Shipment checkpoint references an unknown product.');
      score += 45;
    } else {
      const temperature = Number(payload.temperatureC);
      if (Number.isFinite(temperature)) {
        if (temperature < product.temperatureMin || temperature > product.temperatureMax) {
          findings.push(`Temperature ${temperature}C is outside configured range ${product.temperatureMin}-${product.temperatureMax}C.`);
          score += 34;
        }
      } else {
        findings.push('Shipment checkpoint is missing a numeric temperature reading.');
        score += 18;
      }

      if (payload.location && product.expectedRoute?.length) {
        if (!product.expectedRoute.includes(payload.location)) {
          findings.push(`Location "${payload.location}" is outside the expected route.`);
          score += routeRisk.medium;
        }
      }
    }
  }

  if (type === 'TRANSFER_OWNERSHIP') {
    if (!product) {
      findings.push('Ownership transfer references an unknown product.');
      score += 45;
    } else if (payload.toOrg === product.ownerOrg) {
      findings.push('Ownership transfer target matches current owner.');
      score += 24;
    }

    if (!payload.toOrg) {
      findings.push('Ownership transfer target organization is missing.');
      score += 20;
    }
  }

  if (payload.timestamp) {
    const transactionTime = new Date(payload.timestamp).getTime();
    const lastEventTime = history.length
      ? Math.max(...history.map((event) => new Date(event.timestamp).getTime()).filter(Number.isFinite))
      : 0;
    if (transactionTime && lastEventTime && transactionTime < lastEventTime) {
      findings.push('Transaction timestamp is earlier than the latest product event.');
      score += 20;
    }
  }

  if (!findings.length) {
    findings.push('No material anomaly detected by the rule engine.');
  }

  const riskScore = Math.min(100, Math.max(0, score));
  const riskLevel = riskScore >= 80
    ? 'critical'
    : riskScore >= 55
      ? 'high'
      : riskScore >= 30
        ? 'medium'
        : 'low';

  return {
    riskScore,
    riskLevel,
    approved: riskScore < 80,
    findings
  };
}
