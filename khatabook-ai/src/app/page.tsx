import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Receipt, FileText, BarChart3, Shield, Zap, Globe } from "lucide-react";

export default function Home() {
 return (
 <div className="flex min-h-screen flex-col">
 {/* Header */}
 <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
 <div className="container flex h-16 items-center justify-between">
 <div className="flex items-center gap-2">
 <Receipt className="h-6 w-6 text-primary" />
 <span className="text-xl font-bold">Khatabook AI</span>
 </div>
 <nav className="hidden md:flex gap-6">
 <Link href="#features" className="text-sm font-medium hover:text-primary transition-colors">Features</Link>
 <Link href="#pricing" className="text-sm font-medium hover:text-primary transition-colors">Pricing</Link>
 <Link href="#about" className="text-sm font-medium hover:text-primary transition-colors">About</Link>
 </nav>
 <div className="flex gap-2">
 <Link href="/signup">
 <Button variant="outline">Sign In</Button>
 </Link>
 <Link href="/signup">
 <Button>Get Started</Button>
 </Link>
 </div>
 </div>
 </header>

 {/* Hero Section */}
 <section className="container py-24 md:py-32">
 <div className="flex flex-col items-center text-center space-y-4">
 <div className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 border-transparent bg-primary text-primary-foreground hover:bg-primary/80">
 🚀 Now with AI-powered GST filing
 </div>
 <h1 className="text-4xl font-bold tracking-tighter sm:text-6xl md:text-7xl">
 Smart Invoice & Receipt Scanner <span className="text-primary">for India</span>
 </h1>
 <p className="mx-auto max-w-[700px] text-lg text-muted-foreground md:text-xl">
 Scan receipts with AI, track expenses automatically, generate GST-ready reports, and get paid faster. Built for Indian freelancers and small businesses.
 </p>
 <div className="flex flex-col sm:flex-row gap-4">
 <Link href="/signup">
 <Button size="lg" className="w-full sm:w-auto">
 Start Free Trial
 </Button>
 </Link>
 <Link href="#features">
 <Button size="lg" variant="outline" className="w-full sm:w-auto">
 Learn More
 </Button>
 </Link>
 </div>
 </div>
 </section>

 {/* Features Section */}
 <section id="features" className="container py-24 bg-muted/50">
 <div className="text-center mb-12">
 <h2 className="text-3xl font-bold mb-4">Everything you need to manage your finances</h2>
 <p className="text-muted-foreground max-w-2xl mx-auto">
 Powerful features designed specifically for Indian businesses and freelancers.
 </p>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
 <FeatureCard
 icon={<Receipt className="h-8 w-8" />}
 title="AI Receipt Scanner"
 description="Snap a photo of any receipt and our AI extracts all the details automatically. Supports Hindi and English."
 />
 <FeatureCard
 icon={<FileText className="h-8 w-8" />}
 title="Smart Invoices"
 description="Create professional invoices in seconds. Auto-calculate GST and send directly to clients."
 />
 <FeatureCard
 icon={<BarChart3 className="h-8 w-8" />}
 title="GST Reports"
 description="Generate GSTR-1 and GSTR-3B ready reports automatically. Never miss a filing deadline."
 />
 <FeatureCard
 icon={<Shield className="h-8 w-8" />}
 title="Bank-Level Security"
 description="Your financial data is encrypted end-to-end. We comply with Indian data protection regulations."
 />
 <FeatureCard
 icon={<Zap className="h-8 w-8" />}
 title="Lightning Fast"
 description="Scan and process receipts in under 3 seconds. Optimized for mobile and desktop."
 />
 <FeatureCard
 icon={<Globe className="h-8 w-8" />}
 title="Multi-Language"
 description="Full support for Hindi and English. More Indian languages coming soon."
 />
 </div>
 </section>

 {/* Pricing Section */}
 <section id="pricing" className="container py-24">
 <div className="text-center mb-12">
 <h2 className="text-3xl font-bold mb-4">Simple, transparent pricing</h2>
 <p className="text-muted-foreground">Start free, upgrade when you need more.</p>
 </div>
 <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
 <PricingCard
 name="Free"
 price="₹0"
 description="Perfect for trying out"
 features={['10 scans/month', 'Basic expense tracking', '5 invoices/month', 'Email support']}
 />
 <PricingCard
 name="Pro"
 price="₹149"
 period="/month"
 description="For serious freelancers"
 features={['Unlimited scans', 'GST reports', 'Unlimited invoices', 'Priority support', 'UPI payment reminders']}
 highlighted
 />
 <PricingCard
 name="Business"
 price="₹499"
 period="/month"
 description="For small businesses"
 features={['Everything in Pro', 'Multi-user access', 'White-label invoices', 'API access', 'Dedicated support']}
 />
 </div>
 </section>

 {/* Footer */}
 <footer className="border-t py-12">
 <div className="container text-center text-sm text-muted-foreground">
 <p> Khatabook AI. Built with ❤️ in India.</p>
 </div>
 </footer>
 </div>
 );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
 return (
 <Card>
 <CardHeader>
 <div className="mb-4 text-primary">{icon}</div>
 <CardTitle>{title}</CardTitle>
 </CardHeader>
 <CardContent>
 <CardDescription>{description}</CardDescription>
 </CardContent>
 </Card>
 );
}

function PricingCard({ name, price, period, description, features, highlighted = false }: {
 name: string;
 price: string;
 period?: string;
 description: string;
 features: string[];
 highlighted?: boolean;
}) {
 return (
 <Card className={highlighted ? 'border-primary shadow-lg scale-105' : ''}>
 <CardHeader>
 <CardTitle className="text-2xl">{name}</CardTitle>
 <div className="mt-4">
 <span className="text-4xl font-bold">{price}</span>
 {period && <span className="text-muted-foreground">{period}</span>}
 </div>
 <CardDescription className="mt-2">{description}</CardDescription>
 </CardHeader>
 <CardContent>
 <ul className="space-y-3 mb-6">
 {features.map((feature, i) => (
 <li key={i} className="flex items-start">
 <span className="text-primary mr-2">✓</span>
 <span className="text-sm">{feature}</span>
 </li>
 ))}
 </ul>
 <Button className="w-full" variant={highlighted ? 'default' : 'outline'}>
 Get Started
 </Button>
 </CardContent>
 </Card>
 );
}
