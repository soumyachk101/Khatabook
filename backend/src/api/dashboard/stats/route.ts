import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(request: NextRequest) {
 try {
 const userId = request.nextUrl.searchParams.get('userId');

 if (!userId) {
 return NextResponse.json({ error: 'User ID required' }, { status: 400 });
 }

 const { data, error } = await supabase
 .from('expenses')
 .select('amount, date')
 .eq('user_id', userId)
 .order('date', { ascending: false });

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json(data);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
