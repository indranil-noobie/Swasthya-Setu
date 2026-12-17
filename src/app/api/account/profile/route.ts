import { NextResponse } from 'next/server';
import { createClient, getAuthUser } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await getAuthUser(supabase);
  if (authError || !user) return NextResponse.json({ error: 'Sign in to load your account.' }, { status: 401 });
  const { data, error } = await supabase.from('profiles').select('full_name,role').eq('id', user.id).maybeSingle();
  if (error) return NextResponse.json({ error: 'Could not load your account.' }, { status: 500 });
  if (!data) return NextResponse.json({ error: 'Your account profile is not ready.' }, { status: 404 });
  return NextResponse.json({ name: data.full_name, role: data.role });
}
