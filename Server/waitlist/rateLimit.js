const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;
const buckets = new Map();

function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim().slice(0, 80);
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
