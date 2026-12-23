/**
 * Recursively strips MongoDB operator keys (starting with '$' or containing '.')
 * and trims control characters from incoming payloads to mitigate NoSQL injection.
 */
function cleanValue(val) {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') {
    // Strip null bytes
    return val.replace(/\0/g, '');
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (typeof val === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(val)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      out[key] = cleanValue(value);
    }
    return out;
  }
  return val;
}

export function sanitizeRequest(req, _res, next) {
  if (req.body && typeof req.body === 'object') req.body = cleanValue(req.body);
  if (req.query && typeof req.query === 'object') req.query = cleanValue(req.query);
  if (req.params && typeof req.params === 'object') req.params = cleanValue(req.params);
  next();
}
