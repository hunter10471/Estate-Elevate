/** @type {import('next').NextConfig} */
const nextConfig = {
	images: {
		remotePatterns: [
			{
				hostname: "res.cloudinary.com",
			},
			{
				hostname: "lh3.googleusercontent.com",
			},
			{
				hostname: "images.unsplash.com",
			},
			{
				hostname: "i.pravatar.cc",
			},
		],
	},
};

export default nextConfig;
