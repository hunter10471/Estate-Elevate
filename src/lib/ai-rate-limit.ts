import { db } from "@/lib/redis.db";

/**
 * Simple per-user daily counter on Upstash. Fails open so a Redis
 * hiccup never blocks the whole feature.
 */
export const checkAiRateLimit = async (
	userId: string,
	feature: string,
	dailyLimit: number
): Promise<boolean> => {
	try {
		const key = `ai_rate:${feature}:${userId}:${new Date()
			.toISOString()
			.slice(0, 10)}`;
		const count = await db.incr(key);
		if (count === 1) {
			await db.expire(key, 60 * 60 * 24);
		}
		return count <= dailyLimit;
	} catch (error) {
		console.error("AI rate limit check failed:", error);
		return true;
	}
};
