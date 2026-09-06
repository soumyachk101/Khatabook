import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: NextRequest) {
 try {
 const body = await request.json();
 const { email } = body;

 if (!email) {
 return NextResponse.json({ error: 'Email required' }, { status: 400 });
 }

 const { error } = await supabase.auth.resetPasswordForEmail(email, {
 redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/reset-password`,
 });

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ message: 'Password reset email sent' });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
