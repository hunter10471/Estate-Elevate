"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Slide, ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import {
	deleteListingAsAdmin,
	toggleUserActive,
} from "../actions/adminActions";

interface AdminUser {
	id: string;
	name: string;
	email: string;
	image: string | null;
	userType: "ADMIN" | "USER";
	isActive: boolean;
	createdAt: string;
	_count: { listings: number };
}

interface AdminListing {
	id: string;
	title: string;
	city: string;
	country: string;
	price: number;
	status: "SALE" | "RENT";
	type: string;
	images: string[];
	createdAt: string;
	listedBy: { name: string; email: string };
}

interface AdminDashboardProps {
	stats: { users: number; properties: number; likes: number };
	users: AdminUser[];
	listings: AdminListing[];
}

const toastOptions = {
	position: "bottom-right",
	autoClose: 4000,
	theme: "colored",
	transition: Slide,
} as const;

const AdminDashboard = ({ stats, users, listings }: AdminDashboardProps) => {
	const [tab, setTab] = useState<"users" | "listings">("users");
	const [busyId, setBusyId] = useState<string | null>(null);

	const handleToggleUser = async (userId: string) => {
		setBusyId(userId);
		const result = await toggleUserActive(userId);
		if (result.success) {
			toast.success("User updated", toastOptions);
		} else {
			toast.error(result.error || "Failed to update user", toastOptions);
		}
		setBusyId(null);
	};

	const handleDeleteListing = async (propertyId: string) => {
		if (!window.confirm("Delete this listing permanently?")) return;
		setBusyId(propertyId);
		const result = await deleteListingAsAdmin(propertyId);
		if (result.success) {
			toast.success("Listing deleted", toastOptions);
		} else {
			toast.error(result.error || "Failed to delete listing", toastOptions);
		}
		setBusyId(null);
	};

	return (
		<div>
			<ToastContainer />
			<h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
				Admin Panel
			</h1>
			<p className="text-gray-500 mt-1">
				Manage users and property listings
			</p>

			<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
				<div className="rounded-xl border border-gray-200 bg-white p-5">
					<span className="text-sm text-gray-500">Total users</span>
					<p className="text-3xl font-bold text-primary">{stats.users}</p>
				</div>
				<div className="rounded-xl border border-gray-200 bg-white p-5">
					<span className="text-sm text-gray-500">Listings</span>
					<p className="text-3xl font-bold text-primary">
						{stats.properties}
					</p>
				</div>
				<div className="rounded-xl border border-gray-200 bg-white p-5">
					<span className="text-sm text-gray-500">Likes</span>
					<p className="text-3xl font-bold text-primary">{stats.likes}</p>
				</div>
			</div>

			<div className="flex gap-2 mt-8 border-b border-gray-200">
				{(["users", "listings"] as const).map((value) => (
					<button
						key={value}
						onClick={() => setTab(value)}
						className={`px-4 py-2 text-sm font-semibold capitalize border-b-2 -mb-px transition-colors ${
							tab === value
								? "border-primary text-primary"
								: "border-transparent text-gray-500 hover:text-gray-700"
						}`}
					>
						{value}
					</button>
				))}
			</div>

			{tab === "users" && (
				<div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white">
					<table className="w-full text-sm text-left">
						<thead className="bg-gray-50 text-gray-500 uppercase text-xs">
							<tr>
								<th className="px-4 py-3">User</th>
								<th className="px-4 py-3">Role</th>
								<th className="px-4 py-3">Listings</th>
								<th className="px-4 py-3">Joined</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3 text-right">Action</th>
							</tr>
						</thead>
						<tbody>
							{users.map((user) => (
								<tr
									key={user.id}
									className="border-t border-gray-100 hover:bg-gray-50"
								>
									<td className="px-4 py-3">
										<div className="flex items-center gap-3">
											<Image
												src={user.image || "/no-avatar.jpg"}
												alt={user.name}
												width={32}
												height={32}
												className="rounded-full object-cover w-8 h-8"
											/>
											<div>
												<p className="font-semibold text-gray-800">
													{user.name}
												</p>
												<p className="text-xs text-gray-500">
													{user.email}
												</p>
											</div>
										</div>
									</td>
									<td className="px-4 py-3">{user.userType}</td>
									<td className="px-4 py-3">{user._count.listings}</td>
									<td className="px-4 py-3">
										{new Date(user.createdAt).toLocaleDateString()}
									</td>
									<td className="px-4 py-3">
										<span
											className={`px-2 py-1 rounded-full text-xs font-semibold ${
												user.isActive
													? "bg-green-100 text-green-700"
													: "bg-red-100 text-red-700"
											}`}
										>
											{user.isActive ? "Active" : "Deactivated"}
										</span>
									</td>
									<td className="px-4 py-3 text-right">
										<button
											disabled={
												busyId === user.id ||
												user.userType === "ADMIN"
											}
											onClick={() => handleToggleUser(user.id)}
											className="text-sm font-semibold text-primary hover:underline disabled:text-gray-300 disabled:no-underline"
										>
											{user.isActive ? "Deactivate" : "Activate"}
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}

			{tab === "listings" && (
				<div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white">
					<table className="w-full text-sm text-left">
						<thead className="bg-gray-50 text-gray-500 uppercase text-xs">
							<tr>
								<th className="px-4 py-3">Property</th>
								<th className="px-4 py-3">Location</th>
								<th className="px-4 py-3">Price</th>
								<th className="px-4 py-3">Status</th>
								<th className="px-4 py-3">Listed by</th>
								<th className="px-4 py-3 text-right">Action</th>
							</tr>
						</thead>
						<tbody>
							{listings.map((listing) => (
								<tr
									key={listing.id}
									className="border-t border-gray-100 hover:bg-gray-50"
								>
									<td className="px-4 py-3">
										<div className="flex items-center gap-3">
											{listing.images[0] && (
												<Image
													src={listing.images[0]}
													alt={listing.title}
													width={48}
													height={36}
													className="rounded object-cover w-12 h-9"
												/>
											)}
											<Link
												href={`/properties/${listing.id}`}
												className="font-semibold text-gray-800 hover:text-primary"
											>
												{listing.title}
											</Link>
										</div>
									</td>
									<td className="px-4 py-3">
										{listing.city}, {listing.country}
									</td>
									<td className="px-4 py-3">
										${listing.price.toLocaleString()}
									</td>
									<td className="px-4 py-3">
										<span className="px-2 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
											{listing.status}
										</span>
									</td>
									<td className="px-4 py-3">
										<p className="text-gray-800">
											{listing.listedBy.name}
										</p>
										<p className="text-xs text-gray-500">
											{listing.listedBy.email}
										</p>
									</td>
									<td className="px-4 py-3 text-right">
										<button
											disabled={busyId === listing.id}
											onClick={() => handleDeleteListing(listing.id)}
											className="text-sm font-semibold text-red-600 hover:underline disabled:text-gray-300"
										>
											Delete
										</button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)}
		</div>
	);
};

export default AdminDashboard;
