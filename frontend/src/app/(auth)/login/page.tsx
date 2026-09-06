'use client';

import { useState } from 'react';
import { signInWithPassword } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function LoginPage() {
 const [email, setEmail] = useState('');
 const [password, setPassword] = useState('');
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);

 const handleSubmit = async (e: React.FormEvent) => {
 e.preventDefault();
 setLoading(true);
 setError(null);

 try {
 const { error } = await signInWithPassword(email, password);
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
 placeholder="••••••••"
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 required
 disabled={loading}
 />
 </div>

 {error && (
 <p className="text-sm text-destructive">{error}</p>
 )}

 <Button type="submit" className="w-full" disabled={loading}>
 {loading ? 'Signing in...' : 'Sign In'}
 </Button>

 <p className="text-center text-sm text-muted-foreground">
 Don't have an account?{' '}
 <a href="/signup" className="text-primary hover:underline">Sign up</a>
 </p>
 </form>
 );
}
