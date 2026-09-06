'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ForgotPasswordPage() {
 const [email, setEmail] = useState('');
 const [sent, setSent] = useState(false);

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 // In production, call your password-reset API route
 setSent(true);
 };

 return (
 <form onSubmit={handleSubmit} className="space-y-4">
 <p className="text-sm text-muted-foreground">
 Enter your email and we'll send you a link to reset your password.
 </p>
 <div className="space-y-2">
 <label htmlFor="email" className="text-sm font-medium">Email</label>
 <Input
 id="email"
 type="email"
 placeholder="you@example.com"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 required
 />
 </div>

 {sent ? (
 <p className="text-sm text-green-600">
 Check your email for a reset link.
 </p>
 ) : (
 <Button type="submit" className="w-full">Send Reset Link</Button>
 )}

 <p className="text-center text-sm text-muted-foreground">
 Remember your password?{' '}
 <a href="/login" className="text-primary hover:underline">Sign in</a>
 </p>
 </form>
 );
}
