"use server";

import prisma from "@/lib/prisma";
import { UserType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "../../../utils/helpers";

const requireAdmin = async () => {
	const user = await getSessionUser();
	if (!user || user.userType !== UserType.ADMIN) {
		throw new Error("Admin access required");
	}
	return user;
};

export const getAdminStats = async () => {
	await requireAdmin();
	const [users, properties, likes] = await Promise.all([
		prisma.user.count(),
		prisma.property.count(),
		prisma.likedProperty.count(),
	]);
	return { users, properties, likes };
};

export const getAllUsers = async () => {
	await requireAdmin();
	return prisma.user.findMany({
		select: {
			id: true,
			name: true,
			email: true,
			image: true,
			userType: true,
			isActive: true,
			createdAt: true,
			_count: { select: { listings: true } },
		},
		orderBy: { createdAt: "desc" },
	});
};

export const toggleUserActive = async (
	userId: string
): Promise<{ success: boolean; error?: string }> => {
	try {
		const admin = await requireAdmin();
		if (admin.id === userId) {
			return { success: false, error: "You cannot deactivate yourself" };
		}
		const user = await prisma.user.findUnique({ where: { id: userId } });
		if (!user) {
			return { success: false, error: "User not found" };
		}
		await prisma.user.update({
			where: { id: userId },
			data: { isActive: !user.isActive },
		});
		revalidatePath("/admin");
		return { success: true };
	} catch (error) {
		console.error("Error toggling user active state:", error);
		return { success: false, error: "Failed to update user" };
	}
};

export const getAllListings = async () => {
	await requireAdmin();
	return prisma.property.findMany({
		select: {
			id: true,
			title: true,
			city: true,
			country: true,
			price: true,
			status: true,
			type: true,
			images: true,
			createdAt: true,
			listedBy: { select: { name: true, email: true } },
		},
		orderBy: { createdAt: "desc" },
	});
};

export const deleteListingAsAdmin = async (
	propertyId: string
): Promise<{ success: boolean; error?: string }> => {
	try {
		await requireAdmin();
		await prisma.property.delete({ where: { id: propertyId } });
		revalidatePath("/admin");
		revalidatePath("/properties");
		return { success: true };
	} catch (error) {
		console.error("Error deleting listing:", error);
		return { success: false, error: "Failed to delete listing" };
	}
};
