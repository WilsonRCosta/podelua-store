// Simple in-memory rate limit per IP. On Vercel each instance keeps its own counter,
// so this stops bursts from one source rather than being an exact global limit.
function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // ip -> timestamps within the window

  return (req, res, next) => {
    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const recent = (hits.get(ip) || []).filter((t) => now - t < windowMs);

    if (recent.length >= max) {
      res.set('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({ error: message });
    }
    recent.push(now);
    hits.set(ip, recent);

    // Keep memory bounded: drop IPs with no recent hits.
    if (hits.size > 5000) {
      for (const [key, times] of hits) if (!times.some((t) => now - t < windowMs)) hits.delete(key);
    }
    next();
  };
}

module.exports = { rateLimit };
