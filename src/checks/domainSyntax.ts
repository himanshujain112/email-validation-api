export function checkDomainSyntax(domain: string): boolean {
	if (!domain) return false;

	const d = domain.toLowerCase();

	// length limits
	if (d.length < 3 || d.length > 253) return false;

	// must contain at least one dot
	if (!d.includes(".")) return false;

	// no leading/trailing dot
	if (d.startsWith(".") || d.endsWith(".")) return false;

	// no spaces
	if (d.includes(" ")) return false;

	const labels = d.split(".");

	for (const label of labels) {
		// label rules
		if (!label) return false; // no empty labels
		if (label.length > 63) return false;
		if (label.startsWith("-") || label.endsWith("-")) return false;

		// allowed chars: a-z 0-9 -
		if (!/^[a-z0-9-]+$/.test(label)) return false;
	}

	// TLD sanity: must contain at least one letter
	const tld = labels[labels.length - 1]!;
	if (!/[a-z]/.test(tld)) return false;

	return true;
}
