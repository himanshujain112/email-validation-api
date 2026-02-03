import type { Verdict } from "./verdict";
import type { Reason } from "./reasons";
import type { EmailChecks } from "./checks";
import type { DomainInfo } from "./domain";
import type { MxInfo } from "./mx";
import type { MetaInfo } from "./meta";

export interface EmailValidationResponse {
	email: string;

	verdict: Verdict;
	score: number;
	reason?: Reason;

	checks: EmailChecks;

	domain?: DomainInfo;
	mx?: MxInfo;

	meta: MetaInfo;
}
