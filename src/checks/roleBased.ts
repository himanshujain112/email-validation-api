const ROLE_PREFIXES = new Set([
	"admin",
	"support",
	"info",
	"sales",
	"contact",
	"help",
	"billing",
	"team",
	"office",
	"hello",
]);

const ROLE_SEPARATORS = ["", ".", "_", "-", "+"];

export function checkRoleBased(localPart: string): boolean {
	if (!localPart) return false;

	const normalized = localPart.toLowerCase();

	for (const role of ROLE_PREFIXES) {
		// exact match
		if (normalized === role) return true;

		for (const sep of ROLE_SEPARATORS) {
			// role + separator + anything
			if (sep && normalized.startsWith(`${role}${sep}`)) {
				return true;
			}

			// role + digits (admin123)
			if (!sep && /^\d/.test(normalized.slice(role.length))) {
				if (normalized.startsWith(role)) return true;
			}
		}
	}

	return false;
}
