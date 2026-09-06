import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
 try {
 const { data, error } = await supabase
 .from('expenses')
 .select('*')
 .order('date', { ascending: false });

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json(data);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}

export async function POST(request: NextRequest) {
 try {
 const body = await request.json();
 const { userId, businessId, category, amount, description, receiptUrl, date } = body;

 if (!userId || !category || !amount || !date) {
 return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
 }

 const { data, error } = await supabase
 .from('expenses')
 .insert({
 user_id: userId,
 business_id: businessId,
 category,
 amount,
 description,
 receipt_url: receiptUrl,
 date,
 })
 .select()
 .single();

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json(data, { status: 201 });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
