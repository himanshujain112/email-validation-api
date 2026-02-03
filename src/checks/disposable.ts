import fs from "fs";
import path from "path";

let DISPOSABLE_SET: Set<string> | null = null;
let loadError: Error | null = null;

export function loadDisposableDomains() {
	// Already loaded or failed → do nothing
	if (DISPOSABLE_SET || loadError) return;

	const filePath = path.resolve(
		process.cwd(),
		"data",
		"disposableDomain.txt",
	);

	try {
		const raw = fs.readFileSync(filePath, "utf-8");

		const set = new Set<string>();

		for (const line of raw.split(/\r?\n/)) {
			const domain = line.trim().toLowerCase();
			if (domain && !domain.startsWith("#")) {
				set.add(domain);
			}
		}

		DISPOSABLE_SET = set;
		console.log(`[disposable] Loaded ${set.size} domains`);
	} catch (err) {
		loadError = err as Error;
		console.error("[disposable] Failed to load disposable domains", err);
		// DO NOT exit — let requests fail gracefully
	}
}

export function checkDisposable(domain: string): boolean {
	// Lazy load for serverless cold starts
	if (!DISPOSABLE_SET && !loadError) {
		loadDisposableDomains();
	}

	if (!DISPOSABLE_SET) {
		// Fail open: don't block emails if data unavailable
		return false;
	}

	const parts = domain.toLowerCase().split(".");

	for (let i = 0; i < parts.length - 1; i++) {
		const candidate = parts.slice(i).join(".");
		if (DISPOSABLE_SET.has(candidate)) {
			return true;
		}
	}

	return false;
}
