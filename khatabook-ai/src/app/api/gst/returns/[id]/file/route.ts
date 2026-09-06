import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 // Here you would integrate with GST portal API
 // For now, just update status to filed
 const { data, error } = await supabase
 .from('gst_returns')
 .update({ status: 'filed', filed_at: new Date().toISOString() })
 .eq('id', params.id)
 .select()
 .single();

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ message: 'GST return filed successfully', return: data });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
