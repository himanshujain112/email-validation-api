import { validateEmail } from "../engine/validator";
import { pLimit } from "../utils/pLimit";
import { buildErrorResponse } from "../utils/errorResponse";
import { Reason } from "../types/reasons";

const MAX_BULK_SIZE = 100;
const MAX_CONCURRENCY = 5;

export async function bulkValidateController(
	request: Request,
	corsHeaders: Record<string, string>,
): Promise<Response> {
	let body: any;

	try {
		body = await request.json();
	} catch {
		return new Response(
			JSON.stringify({
				error: "Invalid JSON body",
			}),
			{
				status: 400,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
	}

	const { emails } = body;

	// Input validation
	if (!Array.isArray(emails)) {
		return new Response(
			JSON.stringify({
				error: "`emails` must be an array of strings",
			}),
			{
				status: 400,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
	}

	if (emails.length === 0) {
		return new Response(
			JSON.stringify({
				error: "`emails` cannot be empty",
			}),
			{
				status: 400,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
	}

	if (emails.length > MAX_BULK_SIZE) {
		return new Response(
			JSON.stringify({
				error: `Maximum ${MAX_BULK_SIZE} emails allowed per request`,
			}),
			{
				status: 400,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
	}

	if (!emails.every((e) => typeof e === "string")) {
		return new Response(
			JSON.stringify({
				error: "`emails` must contain only strings",
			}),
			{
				status: 400,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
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

	return new Response(
		JSON.stringify({
			results,
			meta: {
				total: emails.length,
				processed: results.length,
			},
		}),
		{
			status: 200,
			headers: {
				"Content-Type": "application/json",
				...corsHeaders,
			},
		},
	);
}
