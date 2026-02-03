import type { Request, Response } from "express";
import { validateEmail } from "../engine/validator";
import { buildErrorResponse } from "../utils/errorResponse";
import { Reason } from "../types/reasons";

export async function singleValidateController(req: Request, res: Response) {
	const email =
		typeof req.query.email === "string"
			? req.query.email.trim()
			: undefined;

	if (!email) {
		return res.status(400).json({
			error: "Missing required query param: email",
		});
	}

	try {
		const result = await validateEmail(email, {
			mx: req.query.mx !== "false",
			suggest: req.query.suggest !== "false",
		});

		return res.json(result);
	} catch (err) {
		console.error("[singleValidate]", err);
		return res.status(500).json(buildErrorResponse(email, Reason.UNKNOWN));
	}
}
