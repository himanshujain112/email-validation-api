export function checkSyntax(email: string): boolean {
	const at = email.indexOf("@");
	if (at === -1 || at !== email.lastIndexOf("@")) return false;

	const local = email.slice(0, at);
	const domain = email.slice(at + 1);

	// basic empties
	if (!local || !domain) return false;

	// no spaces
	if (email.includes(" ")) return false;

	// domain rules
	if (!domain.includes(".")) return false;
	if (domain.startsWith(".") || domain.endsWith(".")) return false;
	if (domain.includes("..")) return false;

	// local part sanity (cheap, not RFC)
	if (local.length > 64) return false;

	return true;
}
