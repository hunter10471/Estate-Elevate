"use server";

import { z } from "zod";
import { Type } from "@google/genai";
import prisma from "@/lib/prisma";
import { db } from "@/lib/redis.db";
import { gemini, GEMINI_MODEL } from "@/lib/gemini";
import { checkAiRateLimit } from "@/lib/ai-rate-limit";
import { ListingStatus, PropertyType } from "@prisma/client";
import { getSessionUser } from "../../../utils/helpers";

const PriceEstimateSchema = z.object({
	suggestedPrice: z.number().positive(),
	lowRange: z.number().positive(),
	highRange: z.number().positive(),
	confidence: z.enum(["LOW", "MEDIUM", "HIGH"]),
	reasoning: z.array(z.string()).min(1),
});

export type PriceEstimate = z.infer<typeof PriceEstimateSchema> & {
	comparablesUsed: number;
};

export interface PriceEstimateInput {
	type: PropertyType;
	status: ListingStatus;
	city: string;
	state: string;
	country: string;
	bedrooms: number;
	bathrooms: number;
	area: number;
	yearBuilt?: number | null;
	facilities?: string[];
}

const responseSchema = {
	type: Type.OBJECT,
	properties: {
		suggestedPrice: { type: Type.NUMBER },
		lowRange: { type: Type.NUMBER },
		highRange: { type: Type.NUMBER },
		confidence: { type: Type.STRING, enum: ["LOW", "MEDIUM", "HIGH"] },
		reasoning: { type: Type.ARRAY, items: { type: Type.STRING } },
	},
	required: [
		"suggestedPrice",
		"lowRange",
		"highRange",
		"confidence",
		"reasoning",
	],
};

const getComparables = async (input: PriceEstimateInput) => {
	const base = {
		type: input.type,
		status: input.status,
		bedrooms: { gte: input.bedrooms - 1, lte: input.bedrooms + 1 },
	};
	const select = {
		price: true,
		area: true,
		bedrooms: true,
		bathrooms: true,
		yearBuilt: true,
		city: true,
	};

	let comparables = await prisma.property.findMany({
		where: { ...base, city: { equals: input.city, mode: "insensitive" } },
		select,
		take: 10,
	});

	if (comparables.length < 3) {
		comparables = await prisma.property.findMany({
			where: {
				...base,
				country: { equals: input.country, mode: "insensitive" },
			},
			select,
			take: 10,
		});
	}

	return comparables;
};

export const estimatePrice = async (
	input: PriceEstimateInput
): Promise<
	{ success: true; estimate: PriceEstimate } | { success: false; error: string }
> => {
	try {
		const user = await getSessionUser();
		if (!user) {
			return { success: false, error: "Sign in to use price estimates" };
		}

		const allowed = await checkAiRateLimit(user.id, "price", 50);
		if (!allowed) {
			return {
				success: false,
				error: "Daily estimate limit reached, try again tomorrow",
			};
		}

		const comparables = await getComparables(input);

		const prompt = `You are a real-estate pricing analyst. Estimate a fair ${
			input.status === "RENT" ? "monthly rent" : "sale price"
		} in USD for this property:

${JSON.stringify(
	{
		type: input.type,
		city: input.city,
		state: input.state,
		country: input.country,
		bedrooms: input.bedrooms,
		bathrooms: input.bathrooms,
		areaSqft: input.area,
		yearBuilt: input.yearBuilt ?? "unknown",
		facilities: input.facilities ?? [],
	},
	null,
	2
)}

Comparable listings currently on this marketplace (same ${
			input.status === "RENT" ? "rental" : "sale"
		} market):
${
	comparables.length > 0
		? JSON.stringify(comparables, null, 2)
		: "None available — rely on general market knowledge for the location."
}

Rules:
- lowRange < suggestedPrice < highRange, all positive numbers.
- Weight comparables heavily when available; set confidence HIGH only with 3+ close comparables.
- With no comparables, use typical prices for the location and set confidence LOW.
- reasoning: 2-4 short bullet-style strings explaining the estimate.`;

		const response = await gemini.models.generateContent({
			model: GEMINI_MODEL,
			contents: prompt,
			config: {
				responseMimeType: "application/json",
				responseSchema,
			},
		});

		const estimate = PriceEstimateSchema.parse(
			JSON.parse(response.text ?? "")
		);

		return {
			success: true,
			estimate: { ...estimate, comparablesUsed: comparables.length },
		};
	} catch (error) {
		console.error("Price estimation failed:", error);
		return { success: false, error: "Could not generate a price estimate" };
	}
};

/**
 * Cached price insight for a listed property's detail page (24h TTL).
 */
export const getPriceInsightForProperty = async (
	propertyId: string
): Promise<PriceEstimate | null> => {
	try {
		const cacheKey = `price_insight:${propertyId}`;
		const cached = await db.get<PriceEstimate>(cacheKey);
		if (cached) {
			return cached;
		}

		const property = await prisma.property.findUnique({
			where: { id: propertyId },
		});
		if (!property) return null;

		const comparables = await getComparables({
			type: property.type,
			status: property.status,
			city: property.city,
			state: property.state,
			country: property.country,
			bedrooms: property.bedrooms,
			bathrooms: property.bathrooms,
			area: property.area,
			yearBuilt: property.yearBuilt,
			facilities: property.facilities,
		});

		const prompt = `You are a real-estate pricing analyst. Estimate a fair ${
			property.status === "RENT" ? "monthly rent" : "sale price"
		} in USD for this property (ignore its asking price):

${JSON.stringify(
	{
		type: property.type,
		city: property.city,
		state: property.state,
		country: property.country,
		bedrooms: property.bedrooms,
		bathrooms: property.bathrooms,
		areaSqft: property.area,
		yearBuilt: property.yearBuilt ?? "unknown",
		facilities: property.facilities,
	},
	null,
	2
)}

Comparable listings on this marketplace:
${
	comparables.length > 0
		? JSON.stringify(comparables, null, 2)
		: "None available — rely on general market knowledge for the location."
}

Rules:
- lowRange < suggestedPrice < highRange, all positive numbers.
- Weight comparables heavily when available; confidence HIGH only with 3+ close comparables.
- reasoning: 2-4 short bullet-style strings.`;

		const response = await gemini.models.generateContent({
			model: GEMINI_MODEL,
			contents: prompt,
			config: {
				responseMimeType: "application/json",
				responseSchema,
			},
		});

		const estimate = PriceEstimateSchema.parse(
			JSON.parse(response.text ?? "")
		);
		const insight: PriceEstimate = {
			...estimate,
			comparablesUsed: comparables.length,
		};

		await db.set(cacheKey, insight, { ex: 60 * 60 * 24 });
		return insight;
	} catch (error) {
		console.error("Price insight failed:", error);
		return null;
	}
};
