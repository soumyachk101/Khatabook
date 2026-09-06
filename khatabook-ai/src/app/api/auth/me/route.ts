import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
 const { data: { user } } = await supabase.auth.getUser();

 if (!user) {
 return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
 }

 return NextResponse.json({ user });
}
