/**
 * Disposable/temporary email domain checker
 * Inlined for Cloudflare Workers compatibility
 */

const DISPOSABLE_DOMAINS = new Set([
	"mailinator.com",
	"tempmail.com",
	"10minutemail.com",
	"guerrillamail.com",
	"yopmail.com",
	"trashmail.com",
	"getnada.com",
]);

export function checkDisposable(domain: string): boolean {
	const normalized = domain.toLowerCase();
	const parts = normalized.split(".");

	// Check full domain and all sub-level domains
	for (let i = 0; i < parts.length - 1; i++) {
		const candidate = parts.slice(i).join(".");
		if (DISPOSABLE_DOMAINS.has(candidate)) {
			return true;
		}
	}

	return false;
}
