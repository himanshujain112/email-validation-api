import { Reason } from "../types/reasons";
import type { Verdict } from "../types/verdict";

interface ScoreResult {
	score: number;
	verdict: Verdict;
}

// Configuration (easy to tune)

const BASE_SCORE_EMAIL = 100;
const BASE_SCORE_DOMAIN_ONLY = 90;

// Soft penalties (stackable)
const SOFT_PENALTIES: Partial<Record<Reason, number>> = {
	[Reason.DOMAIN_TYPO]: 30,
	[Reason.SUSPICIOUS_MX]: 20,
	[Reason.CATCH_ALL_DOMAIN]: 20,
	[Reason.FREE_EMAIL_PROVIDER]: 10,
	[Reason.ROLE_BASED_EMAIL]: 15,
};

// Hard failure reasons
const HARD_FAILURES = new Set<Reason>([
	Reason.INVALID_SYNTAX,
	Reason.DOMAIN_NOT_FOUND,
	Reason.NO_MX_RECORDS,
	Reason.DISPOSABLE_DOMAIN,
	Reason.BLOCKED_PROVIDER,
]);

// Helpers

function clamp(score: number): number {
	return Math.max(0, Math.min(100, score));
}

function verdictFromScore(score: number): Verdict {
	if (score >= 80) return "valid";
	if (score >= 40) return "risky";
	return "invalid";
}

// Main scorer

export function scoreEmail(
	reasons: Reason[],
	options?: { domainOnly?: boolean },
): ScoreResult {
	// 1️⃣ Hard failure override
	for (const reason of reasons) {
		if (HARD_FAILURES.has(reason)) {
			return { score: 0, verdict: "invalid" };
		}
	}

	// 2️⃣ Base score
	let score = options?.domainOnly ? BASE_SCORE_DOMAIN_ONLY : BASE_SCORE_EMAIL;

	// 3️⃣ Apply soft penalties (deduped)
	const uniqueReasons = new Set(reasons);

	for (const reason of uniqueReasons) {
		const penalty = SOFT_PENALTIES[reason];
		if (penalty !== undefined) {
			score -= penalty;
		}
	}

	score = clamp(score);

	return {
		score,
		verdict: verdictFromScore(score),
	};
}
