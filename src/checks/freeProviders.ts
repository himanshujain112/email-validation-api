import { FREE_EMAIL_PROVIDERS } from "../data/freeProviders";

export function checkFreeProvider(domain: string): boolean {
	const d = domain.toLowerCase();

	for (const provider of FREE_EMAIL_PROVIDERS) {
		if (d === provider || d.endsWith(`.${provider}`)) {
			return true;
		}
	}

	return false;
}
