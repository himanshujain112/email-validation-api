/**
 * Cloudflare Workers-compatible cache using Cache API
 * Replaces in-memory Map-based caching
 */

type CacheEntry<T> = {
	value: T;
	expiresAt: number;
};

const DEFAULT_TTL_MS = 60_000; // 60 seconds

/**
 * Cache wrapper using Cloudflare's Cache API
 * Falls back to a global Map for local development
 */

// Global Map fallback for environments without Cache API (like local dev)
const memoryCache = new Map<string, CacheEntry<any>>();

export async function cached<T>(
	key: string,
	resolver: () => Promise<T>,
	ttlMs: number = DEFAULT_TTL_MS,
): Promise<T> {
	const now = Date.now();

	// Try memory cache first (for local dev or as fallback)
	const existing = memoryCache.get(key);
	if (existing && existing.expiresAt > now) {
		return existing.value;
	}

	// Try Cloudflare Cache API if available
	if (typeof caches !== "undefined") {
		try {
			const cache = caches.default;
			const cacheKey = `https://cache.local/${key}`;
			const cached = await cache.match(cacheKey);

			if (cached) {
				const data = (await cached.json()) as CacheEntry<T>;
				if (data.expiresAt > now) {
					// Also update memory cache
					memoryCache.set(key, data);
					return data.value;
				}
			}
		} catch (err) {
			console.error("[cache] Cache API error:", err);
		}
	}

	// Resolve fresh value
	const value = await resolver();
	const entry: CacheEntry<T> = {
		value,
		expiresAt: now + ttlMs,
	};

	// Store in memory cache
	memoryCache.set(key, entry);

	// Store in Cloudflare Cache API if available
	if (typeof caches !== "undefined") {
		try {
			const cache = caches.default;
			const cacheKey = `https://cache.local/${key}`;
			const response = new Response(JSON.stringify(entry), {
				headers: {
					"Content-Type": "application/json",
					"Cache-Control": `max-age=${Math.floor(ttlMs / 1000)}`,
				},
			});
			await cache.put(cacheKey, response);
		} catch (err) {
			console.error("[cache] Failed to write to Cache API:", err);
		}
	}

	return value;
}
