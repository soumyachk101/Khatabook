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
 .select('category, amount')
 .eq('user_id', userId);

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 const categories = data.reduce((acc, expense) => {
 acc[expense.category] = (acc[expense.category] || 0) + expense.amount;
 return acc;
 }, {} as Record<string, number>);

 return NextResponse.json(categories);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
