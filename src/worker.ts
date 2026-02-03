/**
 * Cloudflare Workers entry point for Email Validator API
 * Replaces Express server with standard Web APIs
 * Supports RapidAPI headers for authentication and user tracking
 */

import { singleValidateController } from "./controllers/single.controller";
import { bulkValidateController } from "./controllers/bulk.controller";

// RapidAPI IP ranges (as of 2024)
// Source: https://docs.rapidapi.com/docs/ip-whitelisting
const RAPIDAPI_IPS = [
	"52.11.89.71",
	"52.89.7.144",
	"34.209.220.117",
	"54.149.59.7",
	"54.68.222.118",
	"52.35.148.84",
	// IPv6 support
	"2600:1f18:447f:e500::",
	"2600:1f18:447f:e501::",
];

/**
 * Get client IP from request headers
 */
function getClientIP(request: Request): string | null {
	// Cloudflare provides the client IP in CF-Connecting-IP header
	const cfIP = request.headers.get("cf-connecting-ip");
	if (cfIP) return cfIP;

	// Fallback to X-Forwarded-For
	const forwarded = request.headers.get("x-forwarded-for");
	if (forwarded) {
		return forwarded.split(",")[0]?.trim() || null;
	}

	return null;
}

/**
 * Check if IP is from RapidAPI
 */
function isRapidAPIIP(ip: string | null): boolean {
	if (!ip) return false;

	// Check exact match
	if (RAPIDAPI_IPS.includes(ip)) return true;

	// Check IPv6 prefix match
	for (const allowedIP of RAPIDAPI_IPS) {
		if (allowedIP.includes("::") && ip.startsWith(allowedIP.replace("::", ""))) {
			return true;
		}
	}

	return false;
}

export default {
	async fetch(
		request: Request,
		env: Env,
		_ctx: ExecutionContext,
	): Promise<Response> {
		const url = new URL(request.url);
		const { pathname } = url;

		// CORS headers
		const corsHeaders = {
			"Access-Control-Allow-Origin": "*",
			"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
			"Access-Control-Allow-Headers":
				"Content-Type, X-RapidAPI-Key, X-RapidAPI-User, X-RapidAPI-Proxy-Secret",
		};

		// Handle CORS preflight
		if (request.method === "OPTIONS") {
			return new Response(null, { headers: corsHeaders });
		}

		// Extract RapidAPI headers
		const rapidAPIKey = request.headers.get("x-rapidapi-key");
		const rapidAPIUser = request.headers.get("x-rapidapi-user");
		const rapidAPIProxySecret = request.headers.get(
			"x-rapidapi-proxy-secret",
		);

		// Get client IP
		const clientIP = getClientIP(request);

		// Security checks (skip for health check endpoint)
		if (pathname !== "/ping") {
			const strictAuth = env.STRICT_RAPIDAPI_AUTH === "true";
			const ipWhitelistEnabled = env.RAPIDAPI_IP_WHITELIST === "true";

			// IP Whitelist check
			if (ipWhitelistEnabled && !isRapidAPIIP(clientIP)) {
				console.warn(
					`[security] Request from non-RapidAPI IP: ${clientIP || "unknown"}`,
				);
				if (strictAuth) {
					return new Response(
						JSON.stringify({
							error: "Forbidden",
							message:
								"This API is only accessible through RapidAPI. Please use the RapidAPI endpoint.",
						}),
						{
							status: 403,
							headers: {
								"Content-Type": "application/json",
								...corsHeaders,
							},
						},
					);
				}
			}

			// Proxy Secret validation
			if (env.RAPIDAPI_PROXY_SECRET) {
				if (rapidAPIProxySecret !== env.RAPIDAPI_PROXY_SECRET) {
					console.warn(
						`[security] Invalid or missing X-RapidAPI-Proxy-Secret header from IP: ${clientIP || "unknown"}`,
					);
					if (strictAuth) {
						return new Response(
							JSON.stringify({
								error: "Unauthorized",
								message:
									"Invalid or missing authentication. This API is only accessible through RapidAPI.",
							}),
							{
								status: 403,
								headers: {
									"Content-Type": "application/json",
									...corsHeaders,
								},
							},
						);
					}
				}
			}
		}

		// Log RapidAPI user for analytics (optional)
		if (rapidAPIUser) {
			console.log(
				`[analytics] Request from RapidAPI user: ${rapidAPIUser} (IP: ${clientIP || "unknown"})`,
			);
		}

		try {
			// Health check
			if (pathname === "/ping") {
				return new Response("pong", {
					status: 200,
					headers: corsHeaders,
				});
			}

			// Single email validation
			if (pathname === "/v1/email/validate" && request.method === "GET") {
				return await singleValidateController(request, corsHeaders);
			}

			// Bulk email validation
			if (pathname === "/v1/email/bulk" && request.method === "POST") {
				return await bulkValidateController(request, corsHeaders);
			}

			// 404
			return new Response(
				JSON.stringify({
					error: "Not found",
					message: `Route ${pathname} does not exist`,
				}),
				{
					status: 404,
					headers: {
						"Content-Type": "application/json",
						...corsHeaders,
					},
				},
			);
		} catch (err) {
			console.error("[worker] Unhandled error:", err);
			return new Response(
				JSON.stringify({
					error: "Internal server error",
					message: err instanceof Error ? err.message : "Unknown error",
				}),
				{
					status: 500,
					headers: {
						"Content-Type": "application/json",
						...corsHeaders,
					},
				},
			);
		}
	},
};

// Environment bindings type
export interface Env {
	// RapidAPI proxy secret for authentication (set via: wrangler secret put RAPIDAPI_PROXY_SECRET)
	RAPIDAPI_PROXY_SECRET?: string;

	// Enable strict RapidAPI authentication (reject non-RapidAPI requests)
	STRICT_RAPIDAPI_AUTH?: string; // "true" | "false"

	// Enable IP whitelisting (only allow RapidAPI IPs)
	RAPIDAPI_IP_WHITELIST?: string; // "true" | "false"

	// Add KV namespace binding here if you add one later
	// CACHE: KVNamespace;
}
