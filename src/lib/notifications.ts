import prisma from "@/lib/prisma";
import { nanoid } from "nanoid";
import { pusherServer } from "@/lib/pusher";
import { toPusherKey } from "@/lib/utils";
import { db } from "@/lib/redis.db";
import { Notification, NotificationType } from "../../utils/types";

interface CreateNotificationInput {
	receiverId: string;
	senderId: string;
	propertyId?: string;
	type: NotificationType;
}

/**
 * Persists a notification in Redis and pushes it to the receiver over
 * Pusher. Called directly from server actions/routes — no self-fetch.
 */
export const createNotification = async ({
	receiverId,
	senderId,
	propertyId,
	type,
}: CreateNotificationInput) => {
	const sender = await prisma.user.findUnique({ where: { id: senderId } });
	const receiver = await prisma.user.findUnique({ where: { id: receiverId } });

	if (!sender || !receiver) {
		throw new Error("You can only send notifications to users who exist");
	}

	let property;
	if (propertyId) {
		property = await prisma.property.findUnique({
			where: { id: propertyId },
		});
	}

	const timestamp = Date.now();
	const notification: Notification = {
		id: nanoid(),
		receiverId,
		senderId,
		propertyId,
		type,
		timestamp,
	};

	await db.zadd(`notification:${receiverId}`, {
		score: timestamp,
		member: JSON.stringify(notification),
	});

	const { password, ...senderWithoutPassword } = sender;
	await pusherServer.trigger(
		toPusherKey(`notification:${receiverId}`),
		"incoming-notification",
		{
			notification: {
				...notification,
				sender: senderWithoutPassword,
				property,
			},
		}
	);

	return notification;
};
