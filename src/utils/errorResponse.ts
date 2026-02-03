import { Reason } from "../types/reasons";
import type { EmailValidationResponse } from "../types/validationResponse";

export function buildErrorResponse(
	email: string,
	reason: Reason,
): EmailValidationResponse {
	return {
		email,
		verdict: "invalid",
		score: 0,
		reason,

		checks: {
			syntax: false,
			domain_exists: false,
			mx_found: false,
			disposable: false,
			role_based: false,
			free_provider: false,
			catch_all: "unknown",
		},

		meta: {
			execution_ms: 0,
			cached: false,
		},
	};
}
