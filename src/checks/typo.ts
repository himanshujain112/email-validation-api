const COMMON_DOMAIN_TYPOS: Record<string, string> = {
	"gamil.com": "gmail.com",
	"gmial.com": "gmail.com",
	"gmail.co": "gmail.com",

	"hotnail.com": "hotmail.com",
	"hootmail.com": "hotmail.com",

	"yaho.com": "yahoo.com",
	"yaho.co": "yahoo.com",

	"outllok.com": "outlook.com",
	"outlok.com": "outlook.com",
};

export function checkTypo(
	domain: string,
	local?: string,
): {
	typo: boolean;
	correctedDomain: string;
	suggestion?: string;
} {
	const normalizedDomain = domain.toLowerCase();
	const corrected = COMMON_DOMAIN_TYPOS[normalizedDomain];

	if (!corrected) {
		return {
			typo: false,
			correctedDomain: normalizedDomain,
		};
	}

	// domain-only input
	if (!local) {
		return {
			typo: true,
			correctedDomain: corrected,
		};
	}

	return {
		typo: true,
		correctedDomain: corrected,
		suggestion: `${local}@${corrected}`,
	};
}
