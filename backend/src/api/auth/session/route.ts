import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
 try {
 const session = await supabase.auth.getSession();

 if (!session.data.session) {
 return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 }

 return NextResponse.json({ user: session.data.session.user });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}

export async function POST(request: NextRequest) {
 try {
 const body = await request.json();
 const { email, password } = body;

 if (!email || !password) {
 return NextResponse.json({ error: 'Email and password required' }, { status: 400 });
 }

 const { data, error } = await supabase.auth.signUp({
 email,
 password,
 });

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ user: data.user, message: 'Signup successful' });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
