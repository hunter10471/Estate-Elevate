import {
	getAdminStats,
	getAllListings,
	getAllUsers,
} from "../actions/adminActions";
import AdminDashboard from "./AdminDashboard";

export const dynamic = "force-dynamic";

const AdminPage = async () => {
	const [stats, users, listings] = await Promise.all([
		getAdminStats(),
		getAllUsers(),
		getAllListings(),
	]);

	return (
		<AdminDashboard
			stats={stats}
			users={users.map((user) => ({
				...user,
				createdAt: user.createdAt.toISOString(),
			}))}
			listings={listings.map((listing) => ({
				...listing,
				createdAt: listing.createdAt.toISOString(),
			}))}
		/>
	);
};

export default AdminPage;
