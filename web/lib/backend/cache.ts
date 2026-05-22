type CacheEntry<T> = {
  value: T;
  expiresAt: number;
  lastAccessedAt: number;
};

export class TTLCache<T> {
  private readonly maxItems: number;
  private readonly defaultTtlMs: number;
  private readonly entries = new Map<string, CacheEntry<T>>();

  constructor(maxItems = 2000, defaultTtlMs = 5 * 60 * 1000) {
    this.maxItems = maxItems;
    this.defaultTtlMs = defaultTtlMs;
  }

  set(key: string, value: T, ttlMs = this.defaultTtlMs) {
    this.gc();

    this.entries.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
      lastAccessedAt: Date.now(),
    });

    if (this.entries.size > this.maxItems) {
      this.evictLru();
    }
  }

  get(key: string): T | undefined {
    const entry = this.entries.get(key);
    if (!entry) {
      return undefined;
    }

    if (entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      return undefined;
    }

    entry.lastAccessedAt = Date.now();
    return entry.value;
  }

  has(key: string) {
    return this.get(key) !== undefined;
  }

  delete(key: string) {
    this.entries.delete(key);
  }

  clear() {
    this.entries.clear();
  }

  async getOrSet(key: string, supplier: () => Promise<T>, ttlMs?: number) {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const supplied = await supplier();
    this.set(key, supplied, ttlMs);
    return supplied;
  }

  private gc() {
    const now = Date.now();
    this.entries.forEach((entry, key) => {
      if (entry.expiresAt <= now) {
        this.entries.delete(key);
      }
    });
  }

  private evictLru() {
    let oldestKey: string | undefined;
    let oldestTs = Number.POSITIVE_INFINITY;

    this.entries.forEach((entry, key) => {
      if (entry.lastAccessedAt < oldestTs) {
        oldestTs = entry.lastAccessedAt;
        oldestKey = key;
      }
    });

    if (oldestKey) {
      this.entries.delete(oldestKey);
    }
  }
}
