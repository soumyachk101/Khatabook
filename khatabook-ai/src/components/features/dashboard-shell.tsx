import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
 Receipt,
 FileText,
 BarChart3,
 Shield,
 Zap,
 Globe,
 Menu,
} from "lucide-react";

export default function DashboardShell({ children }: { children: React.ReactNode }) {
 return (
 <div className="flex min-h-screen">
 {/* Sidebar */}
 <aside className="hidden md:flex w-64 flex-col border-r bg-background">
 <div className="p-6">
 <Link href="/dashboard" className="flex items-center gap-2">
 <Receipt className="h-6 w-6 text-primary" />
 <span className="text-xl font-bold">Khatabook AI</span>
 </Link>
 </div>
 <nav className="flex-1 space-y-1 px-3">
 <NavItem href="/dashboard" icon={<BarChart3 className="h-4 w-4" />} label="Dashboard" />
 <NavItem href="/receipts" icon={<Receipt className="h-4 w-4" />} label="Receipts" />
 <NavItem href="/invoices" icon={<FileText className="h-4 w-4" />} label="Invoices" />
 <NavItem href="/expenses" icon={<BarChart3 className="h-4 w-4" />} label="Expenses" />
 <NavItem href="/gst" icon={<FileText className="h-4 w-4" />} label="GST" />
 <NavItem href="/settings" icon={<Shield className="h-4 w-4" />} label="Settings" />
 </nav>
 </aside>

 {/* Mobile Header */}
 <div className="md:hidden fixed top-0 left-0 right-0 h-14 border-b bg-background z-50 flex items-center justify-between px-4">
 <Link href="/dashboard" className="flex items-center gap-2">
 <Receipt className="h-5 w-5 text-primary" />
 <span className="font-bold">Khatabook AI</span>
 </Link>
 <Button variant="ghost" size="icon">
 <Menu className="h-5 w-5" />
 </Button>
 </div>

 {/* Main Content */}
 <main className="flex-1 md:ml-0 pt-14 md:pt-0">
 <div className="p-6 md:p-8">{children}</div>
 </main>
 </div>
 );
}

function NavItem({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
 return (
 <Link
 href={href}
 className="flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
 >
 {icon}
 {label}
 </Link>
 );
}
