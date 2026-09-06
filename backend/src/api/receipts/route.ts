export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
 try {
 const { data, error } = await supabase
 .from('receipts')
 .select('*')
 .order('created_at', { ascending: false });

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
 const {
 userId,
 businessId,
 imageUrl,
 rawText,
 extractedData,
 category,
 amount,
 date,
 vendor,
 gstDetails,
 } = body;

 if (!userId || !imageUrl || !amount || !date) {
 return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
 }

 const { data, error } = await supabase
 .from('receipts')
 .insert({
 user_id: userId,
 business_id: businessId,
 image_url: imageUrl,
 raw_text: rawText,
 extracted_data: extractedData,
 category,
 amount,
 date,
 vendor,
 gst_details: gstDetails,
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
