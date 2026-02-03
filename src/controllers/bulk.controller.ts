import type { Request, Response } from "express";
import { validateEmail } from "../engine/validator";
import { pLimit } from "../utils/pLimit";
import { buildErrorResponse } from "../utils/errorResponse";
import { Reason } from "../types/reasons";

const MAX_BULK_SIZE = 100;
const MAX_CONCURRENCY = 5;

export async function bulkValidateController(req: Request, res: Response) {
	const { emails } = req.body;

	// Input validation
	if (!Array.isArray(emails)) {
		return res.status(400).json({
			error: "`emails` must be an array of strings",
		});
	}

	if (emails.length === 0) {
		return res.status(400).json({
			error: "`emails` cannot be empty",
		});
	}

	if (emails.length > MAX_BULK_SIZE) {
		return res.status(400).json({
			error: `Maximum ${MAX_BULK_SIZE} emails allowed per request`,
		});
	}

	if (!emails.every((e) => typeof e === "string")) {
		return res.status(400).json({
			error: "`emails` must contain only strings",
		});
	}

	// Processing
	const limit = pLimit(MAX_CONCURRENCY);

	const tasks = emails.map((email: string) =>
		limit(async () => {
			try {
				return await validateEmail(email);
			} catch (err) {
				console.error("[bulkValidate]", err);
				return buildErrorResponse(email, Reason.UNKNOWN);
			}
		}),
	);

	const results = await Promise.all(tasks);

	return res.json({
		results,
		meta: {
			total: emails.length,
			processed: results.length,
		},
	});
}
