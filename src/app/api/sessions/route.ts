import { NextRequest, NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase';

// GET - List all sessions
export async function GET() {
  const supabase = createServiceClient();
  
  const { data, error } = await supabase
    .from('agent_sessions')
    .select('*')
    .order('last_activity', { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ sessions: data });
}

// POST - Create or update a session
export async function POST(request: NextRequest) {
  const supabase = createServiceClient();
  const body = await request.json();

  const {
    session_key,
    feature_module,
    feature_name,
    phase,
    status,
    current_task,
    questions_pending,
    metadata,
  } = body;

  if (!session_key) {
    return NextResponse.json({ error: 'session_key is required' }, { status: 400 });
  }

  // Upsert - update if exists, create if not
  const { data, error } = await supabase
    .from('agent_sessions')
    .upsert({
      session_key,
      feature_module,
      feature_name,
      phase: phase || 'idle',
      status: status || 'active',
      current_task,
      questions_pending,
      metadata,
      last_activity: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }, {
      onConflict: 'session_key',
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ session: data });
}

// DELETE - End a session
export async function DELETE(request: NextRequest) {
  const supabase = createServiceClient();
  const { searchParams } = new URL(request.url);
  const session_key = searchParams.get('session_key');

  if (!session_key) {
    return NextResponse.json({ error: 'session_key is required' }, { status: 400 });
  }

  const { error } = await supabase
    .from('agent_sessions')
    .update({ status: 'completed', updated_at: new Date().toISOString() })
    .eq('session_key', session_key);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
