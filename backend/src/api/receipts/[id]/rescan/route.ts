import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(
 request: NextRequest,
 { params }: { params: { id: string } }
) {
 try {
 const { data, error } = await supabase
 .from('receipts')
 .update({ needs_rescan: true })
 .eq('id', params.id)
 .select()
 .single();

 if (error) {
 return NextResponse.json({ error: error.message }, { status: 400 });
 }

 return NextResponse.json({ message: 'Receipt queued for rescan', receipt: data });
 } catch (error) {
 return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
 }
}
