import { redirect } from "next/navigation";
import { UserType } from "@prisma/client";
import { getSessionUser } from "../../../utils/helpers";

export default async function AdminLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	// Second layer on top of the middleware guard
	const user = await getSessionUser();
	if (!user || user.userType !== UserType.ADMIN) {
		redirect("/");
	}

	return (
		<main className="max-w-screen-xl mx-auto px-4 lg:px-8 py-8 min-h-screen">
			{children}
		</main>
	);
}
