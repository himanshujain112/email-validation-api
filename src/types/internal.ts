import type { Reason } from "./reasons";

export interface ValidationSignals {
	reasons: Reason[];
	checks: Partial<{
		syntax: boolean;
		domain_exists: boolean;
		mx_found: boolean;
		disposable: boolean;
		role_based: boolean;
		free_provider: boolean;
		catch_all: "yes" | "no" | "unknown";
	}>;
}
