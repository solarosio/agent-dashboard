import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

// GET - List recent activity
export async function GET(request: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(request.url);
  const session_key = searchParams.get('session_key');
  const limit = parseInt(searchParams.get('limit') || '50');

  let query = supabase
    .from('agent_activity')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (session_key) {
    query = query.eq('session_key', session_key);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ activities: data });
}

// POST - Log an activity
export async function POST(request: NextRequest) {
  const supabase = createServiceClient();
  const body = await request.json();

  const {
    session_key,
    event_type,
    message,
    metadata,
  } = body;

  if (!session_key || !event_type || !message) {
    return NextResponse.json(
      { error: 'session_key, event_type, and message are required' },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from('agent_activity')
    .insert({
      session_key,
      event_type,
      message,
      metadata,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Also update the session's last_activity
  await supabase
    .from('agent_sessions')
    .update({ last_activity: new Date().toISOString() })
    .eq('session_key', session_key);

  return NextResponse.json({ activity: data });
}
