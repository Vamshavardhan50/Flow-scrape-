type RateLimitConfig = {
  windowMs: number;
  max: number;
};

type RateLimitRecord = {
  count: number;
  resetAt: number;
};

const records = new Map<string, RateLimitRecord>();

function now() {
  return Date.now();
}

function gc() {
  const current = now();
  records.forEach((value, key) => {
    if (value.resetAt <= current) {
      records.delete(key);
    }
  });
}

export function checkRateLimit(key: string, config: RateLimitConfig) {
  gc();
  const current = now();

  const existing = records.get(key);
  if (!existing || existing.resetAt <= current) {
    const resetAt = current + config.windowMs;
    records.set(key, {
      count: 1,
      resetAt,
    });

    return {
      allowed: true,
      remaining: config.max - 1,
      resetAt,
    };
  }

  existing.count += 1;
  records.set(key, existing);

  return {
    allowed: existing.count <= config.max,
    remaining: Math.max(0, config.max - existing.count),
    resetAt: existing.resetAt,
  };
}
