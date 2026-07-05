import { ZodError } from "zod";
import { sendNotificationSchema } from "../../../../utils/validation/Notification.schema";
import { createNotification } from "@/lib/notifications";
import { getSessionUser } from "../../../../utils/helpers";

export async function POST(req: Request) {
	try {
		const user = await getSessionUser();
		if (!user) {
			return new Response("Unauthorized", { status: 401 });
		}
		const body = await req.json();
		const { receiverId, propertyId, type } =
			sendNotificationSchema.parse(body);
		await createNotification({
			receiverId,
			// The sender is always the authenticated user
			senderId: user.id,
			propertyId,
			type,
		});
		return new Response("OK");
	} catch (error) {
		if (error instanceof ZodError) {
			return new Response("Invalid payload sent", { status: 422 });
		}
		console.error("Error creating notification:", error);
		return new Response("There was an error processing your request", {
			status: 500,
		});
	}
}
