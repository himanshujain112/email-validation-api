import { validateEmail } from "../engine/validator";
import { buildErrorResponse } from "../utils/errorResponse";
import { Reason } from "../types/reasons";

export async function singleValidateController(
	request: Request,
	corsHeaders: Record<string, string>,
): Promise<Response> {
	const url = new URL(request.url);
	const email = url.searchParams.get("email")?.trim();

	if (!email) {
		return new Response(
			JSON.stringify({
				error: "Missing required query param: email",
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

	try {
		const result = await validateEmail(email, {
			mx: url.searchParams.get("mx") !== "false",
			suggest: url.searchParams.get("suggest") !== "false",
		});

		return new Response(JSON.stringify(result), {
			status: 200,
			headers: {
				"Content-Type": "application/json",
				...corsHeaders,
			},
		});
	} catch (err) {
		console.error("[singleValidate]", err);
		return new Response(
			JSON.stringify(buildErrorResponse(email, Reason.UNKNOWN)),
			{
				status: 500,
				headers: {
					"Content-Type": "application/json",
					...corsHeaders,
				},
			},
		);
	}
}
