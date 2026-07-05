import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { listPropertyFormSchema } from "../../../../utils/validation/ListPropertyForm.schema";
import prisma from "@/lib/prisma";
import { getSessionUser } from "../../../../utils/helpers";

export async function POST(request: Request) {
	try {
		const user = await getSessionUser();
		if (!user) {
			return NextResponse.json(
				{ error: "You must be logged in to list a property." },
				{ status: 401 }
			);
		}
		const body = await request.json();
		const parsedBody = listPropertyFormSchema.parse(body);
		const newListing = await prisma.property.create({
			// Never trust the client for ownership — always the session user
			data: { ...parsedBody, listedById: user.id },
		});
		return NextResponse.json(
			{ message: "Property listed successfully.", property: newListing },
			{ status: 201 }
		);
	} catch (error: any) {
		if (error instanceof ZodError) {
			return NextResponse.json(
				{
					error: error.errors.map((err) => err.message),
				},
				{ status: 400 }
			);
		}
		console.error("Error creating property listing:", error);
		return NextResponse.json(
			{
				error: error.message
					? error.message
					: "An error occurred while listing your property.",
			},
			{ status: error.status ? error.status : 500 }
		);
	}
}
