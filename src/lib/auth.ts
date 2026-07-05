import { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import { loginFormSchema } from "../../utils/validation/LoginForm.schema";
import prisma from "@/lib/prisma";
import { ZodError } from "zod";
import bcrypt from "bcrypt";

declare module "next-auth" {
	interface Profile {
		picture?: string;
	}
}

export const authOptions: AuthOptions = {
	session: { strategy: "jwt" },
	providers: [
		GoogleProvider({
			clientId: process.env.GOOGLE_CLIENT_ID as string,
			clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
		}),
		CredentialsProvider({
			credentials: {
				email: { label: "email", type: "email" },
				password: { label: "password", type: "password" },
			},
			async authorize(credentials) {
				try {
					const parsedCredentials = loginFormSchema.parse(credentials);
					const existingUser = await prisma.user.findUnique({
						where: { email: parsedCredentials.email },
					});
					if (!existingUser || !existingUser.password) {
						throw new Error("Invalid credentials");
					}
					const passwordCorrect = await bcrypt.compare(
						parsedCredentials.password,
						existingUser.password
					);
					if (!passwordCorrect) {
						throw new Error("Invalid credentials");
					}
					return {
						id: existingUser.id,
						email: existingUser.email,
						userType: existingUser.userType,
					};
				} catch (error) {
					if (error instanceof ZodError) {
						throw new Error("Validation failed");
					}
					if (error instanceof Error) {
						throw error;
					}
					throw new Error("Authorization failed");
				}
			},
		}),
	],
	callbacks: {
		async jwt({ user, token }) {
			if (user) {
				token.email = user.email;
				token.id = user.id;
				token.userType = user.userType;
			}
			// Google sign-ins carry the provider id, not our DB id — resolve
			// the real user row once and keep the token in sync with it.
			if ((!token.userType || !token.id) && token.email) {
				const dbUser = await prisma.user.findUnique({
					where: { email: token.email },
				});
				if (dbUser) {
					token.id = dbUser.id;
					token.userType = dbUser.userType;
				}
			}
			return token;
		},
		async signIn({ account, profile }) {
			if (account?.type === "credentials") {
				return true;
			}
			if (!profile?.email) {
				throw new Error("No profile");
			}
			if (profile && profile.name)
				await prisma.user.upsert({
					where: { email: profile?.email },
					create: {
						email: profile.email,
						name: profile.name,
						image: profile.picture,
					},
					update: {
						name: profile.name,
						image: profile.picture,
					},
				});

			return true;
		},
	},
};
