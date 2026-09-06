import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const { data: invoice } = await supabase
 .from('invoices')
 .select('*')
 .eq('id', params.id)
 .single();

 if (!invoice) {
 return NextResponse.json({ error: 'Invoice not found' }, { status: 404 });
 }

 // Here you would integrate with email service
 // For now, just update status to 'sent'
 const { data, error } = await supabase
 .from('invoices')
 .update({ status: 'sent' })
 .eq('id', params.id)
 .select()
 .single();

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ message: 'Invoice sent successfully', invoice: data });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
