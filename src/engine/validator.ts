import { Reason, pickPrimaryReason } from "../types/reasons";
import type { EmailValidationResponse } from "../types/validationResponse";
import { scoreEmail } from "./scorer";

import { checkSyntax } from "../checks/syntax";
import { checkDomainSyntax } from "../checks/domainSyntax";
import { checkDomainExists } from "../checks/domain";
import { checkTypo } from "../checks/typo";
import { checkDisposable } from "../checks/disposable";
import { checkMx } from "../checks/mx";
import { checkRoleBased } from "../checks/roleBased";
import { checkFreeProvider } from "../checks/freeProviders";

interface ValidateOptions {
	mx?: boolean;
	suggest?: boolean;
}

export async function validateEmail(
	input: string,
	options: ValidateOptions = {},
): Promise<EmailValidationResponse> {
	const start = Date.now();

	const reasons: Reason[] = [];
	const checks: Partial<EmailValidationResponse["checks"]> = {};

	let domainInfo: EmailValidationResponse["domain"];
	let mxInfo: EmailValidationResponse["mx"];

	// -----------------
	// Stage 0: normalize & intent
	// -----------------
	const normalized = input.trim().toLowerCase();
	const isEmail = normalized.includes("@");

	let local: string | undefined;
	let domain: string;

	if (isEmail) {
		const [l, d] = normalized.split("@");
		local = l!;
		domain = d!;
	} else {
		domain = normalized;
	}

	// -----------------
	// Stage 1: syntax
	// -----------------
	if (isEmail) {
		const syntaxOk = checkSyntax(normalized);
		checks.syntax = syntaxOk;

		if (!syntaxOk) {
			reasons.push(Reason.INVALID_SYNTAX);
			return finalize();
		}
	} else {
		const domainSyntaxOk = checkDomainSyntax(domain);
		checks.syntax = domainSyntaxOk;

		if (!domainSyntaxOk) {
			reasons.push(Reason.INVALID_SYNTAX);
			return finalize();
		}
	}

	// -----------------
	// Stage 2: domain exists
	// -----------------
	const domainExists = await checkDomainExists(domain);
	checks.domain_exists = domainExists;

	if (!domainExists) {
		reasons.push(Reason.DOMAIN_NOT_FOUND);
		return finalize();
	}

	// -----------------
	// Stage 3: typo detection
	// -----------------
	if (options.suggest !== false) {
		const typo = checkTypo(domain, local ?? "");

		if (typo.typo) {
			reasons.push(Reason.DOMAIN_TYPO);
			domainInfo = {
				input: domain,
				normalized: typo.correctedDomain,
				...(typo.suggestion ? { suggestion: typo.suggestion } : {}),
			};
		}
	}

	// -----------------
	// Stage 3.5: role-based email (EMAIL ONLY)
	// -----------------
	if (isEmail && local) {
		const isRole = checkRoleBased(local);
		checks.role_based = isRole;

		if (isRole) {
			reasons.push(Reason.ROLE_BASED_EMAIL);
		}
	}

	// -----------------
	// Stage 3.6: free email provider (EMAIL ONLY)
	// -----------------
	if (isEmail) {
		const isFree = checkFreeProvider(domain);
		checks.free_provider = isFree;

		if (isFree) {
			reasons.push(Reason.FREE_EMAIL_PROVIDER);
		}
	}

	// -----------------
	// Stage 4: disposable
	// -----------------
	const disposable = checkDisposable(domain);
	checks.disposable = disposable;

	if (disposable) {
		reasons.push(Reason.DISPOSABLE_DOMAIN);
		return finalize();
	}

	// -----------------
	// Stage 5: MX
	// -----------------
	if (options.mx !== false) {
		const mx = await checkMx(domain);
		checks.mx_found = mx.found;

		if (!mx.found) {
			reasons.push(Reason.NO_MX_RECORDS);
			return finalize();
		}

		mxInfo = {
			host: mx.host!,
			priority: mx.priority!,
			ip: mx.ip,
		};

		if (mx.suspicious) {
			reasons.push(Reason.SUSPICIOUS_MX);
		}
	}

	// // -----------------
	// // Stage 6: finalize
	// // -----------------
	// if (reasons.length === 0) {
	// 	reasons.push(Reason.VALID);
	// }

	return finalize();

	// -----------------
	// Response builder
	// -----------------
	function finalize(): EmailValidationResponse {
		const primaryReason =
			reasons.length > 0 ? pickPrimaryReason(reasons) : undefined;

		const { score, verdict } = scoreEmail(reasons, {
			domainOnly: !isEmail,
		});

		return {
			email: normalized,
			verdict,
			score,
			reason: primaryReason,
			checks: checks as EmailValidationResponse["checks"],
			domain: domainInfo,
			mx: mxInfo,
			meta: {
				execution_ms: Date.now() - start,
				cached: false,
			},
		};
	}
}
