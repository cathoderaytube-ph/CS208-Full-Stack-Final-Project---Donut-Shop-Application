/**
 * Tiny in-memory rate limiter (no external library)
 * Allows `max` requests per `windowMs` per key (we use the client IP)
 */
function createRateLimiter({ windowMs, max }) {
  const hits = new Map(); // key -> array of timestamps

  return function isLimited(key, now = Date.now()) {
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      hits.set(key, recent);
      return true;
    }
    recent.push(now);
    hits.set(key, recent);

    // Occasional cleanup so the map can't grow forever.
    if (hits.size > 1000) {
      for (const [k, times] of hits) {
        if (times.every((t) => now - t >= windowMs)) hits.delete(k);
      }
    }
    return false;
  };
}

module.exports = { createRateLimiter };
