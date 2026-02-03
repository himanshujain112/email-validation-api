type CacheEntry<T> = {
	value: T;
	expiresAt: number;
};

const cache = new Map<string, CacheEntry<any>>();

const DEFAULT_TTL_MS = 60_000; // 60 seconds

export async function cached<T>(
	key: string,
	resolver: () => Promise<T>,
	ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
	const now = Date.now();
	const existing = cache.get(key);

	if (existing && existing.expiresAt > now) {
		return existing.value;
	}

	const value = await resolver();

	cache.set(key, {
		value,
		expiresAt: now + ttlMs,
	});

	return value;
}
