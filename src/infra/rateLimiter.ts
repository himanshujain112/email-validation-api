import rateLimit from "express-rate-limit";
import type { Request, Response } from "express";
import net from "net";

// IPv6-safe IP normalization
function normalizeIp(ip: string): string {
	// Remove IPv6 prefix if present
	if (ip.startsWith("::ffff:")) {
		return ip.substring(7);
	}

	// Validate IP format
	if (net.isIP(ip)) {
		return ip;
	}

	return "unknown";
}

// Client identifier
function getClientId(req: Request): string {
	// RapidAPI identity (highest priority)
	const rapidUser =
		req.headers["x-rapidapi-user"] ?? req.headers["x-rapidapi-key"];

	if (typeof rapidUser === "string" && rapidUser.length > 0) {
		return `rapidapi:${rapidUser}`;
	}

	// Proxy-aware IP
	const forwarded = req.headers["x-forwarded-for"];
	const rawIp =
		(typeof forwarded === "string" && forwarded.split(",")[0]) ||
		req.ip ||
		"unknown";

	return `ip:${normalizeIp(rawIp)}`;
}

// Single email limiter
export const singleEmailLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 60,
	standardHeaders: true,
	legacyHeaders: false,
	keyGenerator: getClientId,

	handler: (_req, res: Response) => {
		res.status(429).json({
			error: "Too many requests",
			retry_after_seconds: 60,
		});
	},
});

// Bulk email limiter

export const bulkEmailLimiter = rateLimit({
	windowMs: 60 * 1000,
	max: 10,
	standardHeaders: true,
	legacyHeaders: false,
	keyGenerator: getClientId,

	handler: (_req, res: Response) => {
		res.status(429).json({
			error: "Too many bulk requests",
			retry_after_seconds: 60,
		});
	},
});
