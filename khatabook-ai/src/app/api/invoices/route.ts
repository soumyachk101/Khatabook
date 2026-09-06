import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET() {
 try {
 const { data, error } = await supabase
 .from('invoices')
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
 const { userId, businessId, invoiceNumber, clientName, clientGstin, items, subtotal, cgst, sgst, igst, total, dueDate } = body;

 if (!userId || !invoiceNumber || !clientName || !total) {
 return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
 }

 const { data, error } = await supabase
 .from('invoices')
 .insert({
 user_id: userId,
 business_id: businessId,
 invoice_number: invoiceNumber,
 client_name: clientName,
 client_gstin: clientGstin,
 items,
 subtotal,
 cgst,
 sgst,
 igst,
 total,
 due_date: dueDate,
 status: 'draft',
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
