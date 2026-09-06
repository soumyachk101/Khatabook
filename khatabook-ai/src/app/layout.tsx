import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
 title: "Khatabook AI - Smart Invoice & Receipt Scanner",
 description: "AI-powered invoice and receipt scanner for Indian freelancers and small businesses. Track expenses, manage invoices, and file GST with ease.",
};

export default function RootLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
 <html lang="en">
 <body className={inter.className}>{children}</body>
 </html>
 );
}
