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
 .select('amount, date, category')
 .eq('user_id', userId)
 .gte('date', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
 .order('date', { ascending: true });

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 const monthlyData = data.reduce((acc, expense) => {
 const month = new Date(expense.date).toLocaleDateString('en-IN', { month: 'short' });
 acc[month] = (acc[month] || 0) + expense.amount;
 return acc;
 }, {} as Record<string, number>);

 return NextResponse.json(monthlyData);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
