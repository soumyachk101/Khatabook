'use client';

import { useState } from 'react';
import { signUp } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from 'next/link';

export default function SignupPage() {
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [fullName, setFullName] = useState('');
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setLoading(true);
 setError(null);

 try {
 const { error } = await signUp(email, password, { full_name: fullName });
 if (error) {
 setError(error.message);
 }
 } catch {
 setError('An unexpected error occurred');
 } finally {
 setLoading(false);
 }
 };

 return (
 <form onSubmit={handleSubmit} className="space-y-4">
 <div className="space-y-2">
 <label htmlFor="fullName" className="text-sm font-medium">Full Name</label>
 <Input
 id="fullName"
 type="text"
 placeholder="Rahul Sharma"
 value={fullName}
 onChange={(e) => setFullName(e.target.value)}
 required
 disabled={loading}
 />
 </div>
 <div className="space-y-2">
 <label htmlFor="email" className="text-sm font-medium">Email</label>
 <Input
 id="email"
 type="email"
 placeholder="you@example.com"
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 required
 disabled={loading}
 />
 </div>
 <div className="space-y-2">
 <label htmlFor="password" className="text-sm font-medium">Password</label>
 <Input
 id="password"
 type="password"
 placeholder="At least 8 characters"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 required
 minLength={8}
 disabled={loading}
 />
 </div>

 {error && (
 <p className="text-sm text-destructive">{error}</p>
 )}

 <Button type="submit" className="w-full" disabled={loading}>
 {loading ? 'Creating account...' : 'Create Account'}
 </Button>

 <p className="text-center text-sm text-muted-foreground">
 Already have an account?{' '}
 <a href="/login" className="text-primary hover:underline">Sign in</a>
 </p>
 </form>
 );
}
