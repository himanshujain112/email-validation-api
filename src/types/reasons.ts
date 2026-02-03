export enum Reason {
	// hard failures (verdict = invalid)
	INVALID_SYNTAX = "invalid_syntax",
	DOMAIN_NOT_FOUND = "domain_not_found",
	NO_MX_RECORDS = "no_mx_records",
	DISPOSABLE_DOMAIN = "disposable_domain",
	BLOCKED_PROVIDER = "blocked_provider",

	// risk / quality issues
	DOMAIN_TYPO = "domain_typo",
	CATCH_ALL_DOMAIN = "catch_all_domain",
	SUSPICIOUS_MX = "suspicious_mx",
	FREE_EMAIL_PROVIDER = "free_email_provider",

	ROLE_BASED_EMAIL = "role_based_email",

	// neutral / success
	VALID = "valid",
	UNKNOWN = "unknown",
}

export const REASON_PRIORITY: Reason[] = [
	// hard failures — stop everything
	Reason.INVALID_SYNTAX,
	Reason.DOMAIN_NOT_FOUND,
	Reason.NO_MX_RECORDS,

	// policy blocks
	Reason.DISPOSABLE_DOMAIN,
	Reason.BLOCKED_PROVIDER,

	// risk signals
	Reason.DOMAIN_TYPO,
	Reason.SUSPICIOUS_MX,
	Reason.CATCH_ALL_DOMAIN,
	Reason.ROLE_BASED_EMAIL,
	Reason.FREE_EMAIL_PROVIDER,

	// success
	Reason.VALID,
];

export function pickPrimaryReason(reasons: Reason[]): Reason {
	for (const r of REASON_PRIORITY) {
		if (reasons.includes(r)) return r;
	}
	return Reason.VALID; // safe fallback
}
