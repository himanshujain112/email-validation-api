import { resolveMx, resolve4, resolve6 } from "../infra/dnsOverHttps";
import { cached } from "../infra/dnsCache";
import { SUSPICIOUS_MX_KEYWORDS } from "../data/suspiciousMx";

export async function checkMx(domain: string): Promise<{
	found: boolean;
	host?: string;
	priority?: number;
	ip?: string;
	suspicious: boolean;
}> {
	const normalized = domain.toLowerCase();

	return cached(
		`mx:${normalized}`,
		async () => {
			try {
				const records = await resolveMx(normalized);
				if (!records.length) {
					return { found: false, suspicious: false };
				}

				const primary = records.reduce((best, cur) =>
					cur.priority < best.priority ? cur : best,
				);

				const host = primary.exchange.toLowerCase().replace(/\.$/, "");

				const priority = primary.priority;

				let ip: string | undefined;

				try {
					const [ipv4] = await resolve4(host);
					if (ipv4) ip = ipv4;
				} catch {
					try {
						const [ipv6] = await resolve6(host);
						if (ipv6) ip = ipv6;
					} catch {}
				}

				const suspicious = SUSPICIOUS_MX_KEYWORDS.some((k) =>
					host.includes(k),
				);

				return {
					found: true,
					host,
					priority,
					ip,
					suspicious,
				};
			} catch {
				return { found: false, suspicious: false };
			}
		},
		5 * 60_000,
	);
}
