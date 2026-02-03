/**
 * DNS-over-HTTPS resolver for Cloudflare Workers
 * Uses Cloudflare's 1.1.1.1 DoH API
 * API Docs: https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/make-api-requests/dns-json/
 */

const DOH_ENDPOINT = "https://1.1.1.1/dns-query";

type DnsRecordType = "A" | "AAAA" | "MX" | "TXT" | "CNAME";

interface DohResponse {
	Status: number; // 0 = NOERROR, 2 = SERVFAIL, 3 = NXDOMAIN
	TC: boolean;
	RD: boolean;
	RA: boolean;
	AD: boolean;
	CD: boolean;
	Question: Array<{
		name: string;
		type: number;
	}>;
	Answer?: Array<{
		name: string;
		type: number;
		TTL: number;
		data: string;
	}>;
}

interface MxRecord {
	priority: number;
	exchange: string;
}

/**
 * Resolve DNS records using Cloudflare DoH
 */
async function queryDns(
	name: string,
	type: DnsRecordType,
): Promise<DohResponse> {
	const url = new URL(DOH_ENDPOINT);
	url.searchParams.set("name", name);
	url.searchParams.set("type", type);

	const response = await fetch(url.toString(), {
		headers: {
			Accept: "application/dns-json",
		},
	});

	if (!response.ok) {
		throw new Error(`DoH query failed: ${response.statusText}`);
	}

	return (await response.json()) as DohResponse;
}

/**
 * Resolve IPv4 addresses (A records)
 */
export async function resolve4(domain: string): Promise<string[]> {
	const result = await queryDns(domain, "A");

	if (result.Status !== 0 || !result.Answer) {
		return [];
	}

	return result.Answer.filter((r) => r.type === 1).map((r) => r.data);
}

/**
 * Resolve IPv6 addresses (AAAA records)
 */
export async function resolve6(domain: string): Promise<string[]> {
	const result = await queryDns(domain, "AAAA");

	if (result.Status !== 0 || !result.Answer) {
		return [];
	}

	return result.Answer.filter((r) => r.type === 28).map((r) => r.data);
}

/**
 * Resolve MX records
 * MX data format from DoH: "priority hostname" (e.g., "10 mail.example.com")
 */
export async function resolveMx(domain: string): Promise<MxRecord[]> {
	const result = await queryDns(domain, "MX");

	if (result.Status !== 0 || !result.Answer) {
		return [];
	}

	return result.Answer.filter((r) => r.type === 15).map((r) => {
		// Parse "priority exchange" format
		const parts = r.data.split(" ");
		const priority = Number.parseInt(parts[0] || "0", 10);
		const exchange = parts[1] || "";

		return { priority, exchange };
	});
}

/**
 * Check if domain exists (has any DNS records)
 */
export async function domainHasRecords(domain: string): Promise<boolean> {
	const checks = [resolve4(domain), resolve6(domain), resolveMx(domain)];

	const results = await Promise.allSettled(checks);

	for (const res of results) {
		if (res.status === "fulfilled" && res.value.length > 0) {
			return true;
		}
	}

	return false;
}
