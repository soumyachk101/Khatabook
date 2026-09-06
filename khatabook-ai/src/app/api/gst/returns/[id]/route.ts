import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function GET(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const { data, error } = await supabase
 .from('gst_returns')
 .select('*')
 .eq('id', params.id)
 .single();

 if (error) {
 return NextResponse.json({ error: 'GST return not found' }, { status: 404 });
 }

 return NextResponse.json(data);
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
