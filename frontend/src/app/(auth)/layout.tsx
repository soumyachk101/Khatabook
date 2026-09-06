import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
 title: "Khatabook AI - Sign In",
 description: "Sign in to Khatabook AI - Smart Invoice & Receipt Scanner",
};

export default function AuthLayout({
 children,
}: Readonly<{
 children: React.ReactNode;
}>) {
 return (
 <div className={`${inter.className} flex min-h-screen items-center justify-center bg-muted/30`}>
 <div className="w-full max-w-md px-4">
 <div className="flex items-center justify-center gap-2 mb-8">
 <svg
 xmlns="http://www.w3.org/2000/svg"
 viewBox="0 0 24 24"
 fill="none"
 stroke="currentColor"
 strokeWidth="2"
 strokeLinecap="round"
 strokeLinejoin="round"
 className="h-8 w-8 text-primary"
 >
 <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
 <path d="M8 7h8" />
 <path d="M8 11h8" />
 <path d="M8 15h4" />
 </svg>
 <span className="text-2xl font-bold">Khatabook AI</span>
 </div>
 <div className="rounded-xl border bg-card p-8 shadow-sm">
 {children}
 </div>
 </div>
 </div>
 );
}
