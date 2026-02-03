import { resolve4, resolve6, resolveMx } from "../infra/dnsOverHttps";
import { cached } from "../infra/dnsCache";

function isProbablyResolvableDomain(domain: string): boolean {
	// quick reject: must contain dot and not be IP/localhost
	if (!domain.includes(".")) return false;
	if (domain === "localhost") return false;
	return true;
}

export async function checkDomainExists(domain: string): Promise<boolean> {
	const normalized = domain.toLowerCase();

	if (!isProbablyResolvableDomain(normalized)) {
		return false;
	}

	return cached(
		`domain-exists:${normalized}`,
		async () => {
			const checks = [
				resolve4(normalized),
				resolve6(normalized),
				resolveMx(normalized),
			];

			const results = await Promise.allSettled(checks);

			for (const res of results) {
				if (
					res.status === "fulfilled" &&
					Array.isArray(res.value) &&
					res.value.length > 0
				) {
					return true;
				}
			}

			return false;
		},
		5 * 60_000,
	);
}
