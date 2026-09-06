/** @type {import('next').NextConfig} */
const nextConfig = {
 experimental: {
 serverComponentsExternalPackages: ["@supabase/supabase-js", "razorpay", "crypto-js"],
 },
 images: {
 remotePatterns: [
 { protocol: "https", hostname: "**.supabase.co" },
 { protocol: "https", hostname: "storage.googleapis.com" },
 ],
 },
};

module.exports = nextConfig;
