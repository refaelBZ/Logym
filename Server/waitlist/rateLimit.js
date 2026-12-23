const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;
const buckets = new Map();

// The first X-Forwarded-For entry is whatever the client sent, so it is not
// used. Cloudflare (in front of the host) replaces CF-Connecting-IP with the
// visitor's address; without it, req.ip is the address the host's proxy saw
// (trust proxy = 1 in index.js).
function clientIp(req) {
  const visitor = req.headers['cf-connecting-ip'];
  if (typeof visitor === 'string' && visitor.length > 0) {
    return visitor.trim().slice(0, 80);
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

function waitlistRateLimit(req, res, next) {
  const now = Date.now();
  const ip = clientIp(req);
  let bucket = buckets.get(ip);

  if (!bucket || now - bucket.start >= WINDOW_MS) {
    bucket = { start: now, count: 0 };
    buckets.set(ip, bucket);
  }

  bucket.count += 1;

  if (buckets.size > 5000) {
    for (const [key, value] of buckets) {
      if (now - value.start >= WINDOW_MS) buckets.delete(key);
    }
  }

  if (bucket.count > MAX_REQUESTS) {
    return res.status(429).json({ ok: false });
  }

  return next();
}

module.exports = { waitlistRateLimit };
