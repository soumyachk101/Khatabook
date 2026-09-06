import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const { data, error } = await supabase
 .from('receipts')
 .select('*')
 .eq('id', params.id)
 .single();

 if (error) {
 return NextResponse.json({ error: 'Receipt not found' }, { status: 404 });
 }

 return NextResponse.json(data);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}

export async function DELETE(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const { error } = await supabase
 .from('receipts')
 .delete()
 .eq('id', params.id);

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ message: 'Receipt deleted successfully' });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
