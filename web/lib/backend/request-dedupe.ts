const pending = new Map<string, number>();

function hash(input: string) {
  let hashValue = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hashValue ^= input.charCodeAt(i);
    hashValue = Math.imul(hashValue, 16777619);
  }
  return `h${(hashValue >>> 0).toString(16)}`;
}

function gc(ttlMs: number) {
  const current = Date.now();
  pending.forEach((ts, key) => {
    if (current - ts > ttlMs) {
      pending.delete(key);
    }
  });
}

export function startRequestDedupe(keyInput: string, ttlMs = 10_000) {
  gc(ttlMs);
  const key = hash(keyInput);

  if (pending.has(key)) {
    return {
      duplicated: true,
      release: () => {
        pending.delete(key);
      },
    };
  }

  pending.set(key, Date.now());

  return {
    duplicated: false,
    release: () => {
      pending.delete(key);
    },
  };
}
