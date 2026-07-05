"use server";

import { z } from "zod";
import { Type } from "@google/genai";
import { gemini, GEMINI_MODEL } from "@/lib/gemini";
import { checkAiRateLimit } from "@/lib/ai-rate-limit";
import { getSessionUser } from "../../../utils/helpers";

const ParsedSearchSchema = z.object({
	status: z.enum(["SALE", "RENT"]).nullable(),
	type: z.enum(["HOUSE", "APARTMENT", "VILLA", "GUEST_HOUSE"]).nullable(),
	minPrice: z.number().nullable(),
	maxPrice: z.number().nullable(),
	bedrooms: z.number().int().nullable(),
	bathrooms: z.number().int().nullable(),
	locationQuery: z.string().nullable(),
});

export type ParsedSearch = z.infer<typeof ParsedSearchSchema>;

export type ParseSearchResult =
	| { fallback: false; parsed: ParsedSearch }
	| { fallback: true; query: string };

const responseSchema = {
	type: Type.OBJECT,
	properties: {
		status: {
			type: Type.STRING,
			enum: ["SALE", "RENT"],
			nullable: true,
		},
		type: {
			type: Type.STRING,
			enum: ["HOUSE", "APARTMENT", "VILLA", "GUEST_HOUSE"],
			nullable: true,
		},
		minPrice: { type: Type.NUMBER, nullable: true },
		maxPrice: { type: Type.NUMBER, nullable: true },
		bedrooms: { type: Type.INTEGER, nullable: true },
		bathrooms: { type: Type.INTEGER, nullable: true },
		locationQuery: { type: Type.STRING, nullable: true },
	},
	required: [
		"status",
		"type",
		"minPrice",
		"maxPrice",
		"bedrooms",
		"bathrooms",
		"locationQuery",
	],
};

export const parseSearchQuery = async (
	raw: string
): Promise<ParseSearchResult> => {
	const query = raw.trim();
	if (!query) {
		return { fallback: true, query: raw };
	}

	try {
		const user = await getSessionUser();
		const rateKey = user?.id ?? "anonymous";
		const allowed = await checkAiRateLimit(rateKey, "search", 100);
		if (!allowed) {
			return { fallback: true, query };
		}

		const prompt = `Parse this real-estate search query into structured filters.

Query: "${query}"

Rules:
- status: "SALE" if the user wants to buy/purchase, "RENT" if they want to rent/lease, null if unclear.
- type: one of HOUSE, APARTMENT, VILLA, GUEST_HOUSE — null if not mentioned (map "flat"/"condo" to APARTMENT, "home" alone is NOT enough for HOUSE unless they say "house").
- minPrice / maxPrice: numbers in plain dollars ("under 200k" -> maxPrice 200000, "between 1000 and 2000" -> both). null when absent.
- bedrooms / bathrooms: integer counts ("3 bed" -> bedrooms 3). null when absent.
- locationQuery: the city, area, or country mentioned, as free text — null if none.

Only extract what is actually stated. Do not invent values.`;

		const response = await gemini.models.generateContent({
			model: GEMINI_MODEL,
			contents: prompt,
			config: {
				responseMimeType: "application/json",
				responseSchema,
			},
		});

		const parsed = ParsedSearchSchema.parse(
			JSON.parse(response.text ?? "")
		);
		return { fallback: false, parsed };
	} catch (error) {
		console.error("AI search parsing failed:", error);
		return { fallback: true, query };
	}
};
