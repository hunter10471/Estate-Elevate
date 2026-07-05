"use server";

import nodemailer from "nodemailer";
import { ContactFormSchema } from "../../../utils/validation/ContactForm.schema";

export const sendContactMessage = async (values: {
	name: string;
	email: string;
	description: string;
}): Promise<{ success: boolean; error?: string }> => {
	const parsed = ContactFormSchema.safeParse(values);
	if (!parsed.success) {
		return { success: false, error: "Invalid form data" };
	}
	const { name, email, description } = parsed.data;

	const receiver = process.env.CONTACT_RECEIVER_EMAIL;
	if (!process.env.BREVO_SMTP_USER || !process.env.BREVO_SMTP_KEY || !receiver) {
		console.error("Contact form email env vars are not configured");
		return { success: false, error: "Contact form is not configured" };
	}

	try {
		const transporter = nodemailer.createTransport({
			host: process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com",
			port: 587,
			secure: false,
			auth: {
				user: process.env.BREVO_SMTP_USER,
				pass: process.env.BREVO_SMTP_KEY,
			},
		});

		await transporter.sendMail({
			from: `"Estate Elevate Contact Form" <${receiver}>`,
			to: receiver,
			replyTo: email,
			subject: `Estate Elevate Contact: ${name}`,
			html: `
				<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
					<h2 style="color: #007BFF;">New Contact Form Submission</h2>
					<p><strong>Name:</strong> ${name}</p>
					<p><strong>Email:</strong> ${email}</p>
					<h3>Message:</h3>
					<p style="line-height: 1.6;">${description.replace(/\n/g, "<br>")}</p>
					<p style="color: #666; font-size: 13px; margin-top: 24px;">
						Sent from the Estate Elevate contact form at ${new Date().toLocaleString()}
					</p>
				</div>
			`,
		});

		return { success: true };
	} catch (error) {
		console.error("Error sending contact email:", error);
		return { success: false, error: "Failed to send your message" };
	}
};
