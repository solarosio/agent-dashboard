'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { AgentSession, AgentActivity } from '@/lib/database.types';

export default function Dashboard() {
  const [sessions, setSessions] = useState<AgentSession[]>([]);
  const [activities, setActivities] = useState<AgentActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
    
    // Set up real-time subscriptions
    const sessionsChannel = supabase
      .channel('sessions-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'agent_sessions' },
        () => fetchSessions()
      )
      .subscribe();

    const activityChannel = supabase
      .channel('activity-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'agent_activity' },
        (payload) => {
          setActivities((prev) => [payload.new as AgentActivity, ...prev].slice(0, 50));
        }
      )
      .subscribe();

    // Also poll every 10 seconds as backup
    const interval = setInterval(fetchData, 10000);

    return () => {
      sessionsChannel.unsubscribe();
      activityChannel.unsubscribe();
      clearInterval(interval);
    };
  }, []);

  async function fetchData() {
    await Promise.all([fetchSessions(), fetchActivities()]);
    setLoading(false);
  }

  async function fetchSessions() {
    const { data } = await supabase
      .from('agent_sessions')
      .select('*')
      .order('last_activity', { ascending: false });
    if (data) setSessions(data);
  }

  async function fetchActivities() {
    const { data } = await supabase
      .from('agent_activity')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);
    if (data) setActivities(data);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-white flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  const activeSessions = sessions.filter(s => s.status === 'active');
  const completedSessions = sessions.filter(s => s.status !== 'active');

  return (
    <div className="min-h-screen bg-gray-950 text-white p-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">🤖 Agent Dashboard</h1>
        <p className="text-gray-400 mt-1">Real-time visibility into agent work</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Sessions */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
            Active Sessions ({activeSessions.length})
          </h2>
          
          {activeSessions.length === 0 ? (
            <div className="bg-gray-900 rounded-lg p-6 text-gray-400">
              No active sessions. Agents are idle.
            </div>
          ) : (
            <div className="space-y-4">
              {activeSessions.map((session) => (
                <SessionCard key={session.id} session={session} />
              ))}
            </div>
          )}

          {completedSessions.length > 0 && (
            <>
              <h2 className="text-xl font-semibold mt-8 text-gray-400">
                Recent Completed ({completedSessions.length})
              </h2>
              <div className="space-y-4 opacity-60">
                {completedSessions.slice(0, 5).map((session) => (
                  <SessionCard key={session.id} session={session} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Activity Feed */}
        <div>
          <h2 className="text-xl font-semibold mb-4">📋 Activity Feed</h2>
          <div className="bg-gray-900 rounded-lg p-4 max-h-[calc(100vh-200px)] overflow-y-auto">
            {activities.length === 0 ? (
              <p className="text-gray-400">No activity yet.</p>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => (
                  <ActivityItem key={activity.id} activity={activity} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SessionCard({ session }: { session: AgentSession }) {
  const phaseColors: Record<string, string> = {
    'planning': 'bg-blue-500',
    'building': 'bg-yellow-500',
    'reviewing': 'bg-purple-500',
    'complete': 'bg-green-500',
    'blocked': 'bg-red-500',
  };

  const phaseColor = phaseColors[session.phase.toLowerCase()] || 'bg-gray-500';
  const lastActivity = new Date(session.last_activity);
  const timeSince = getTimeSince(lastActivity);

  return (
    <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${phaseColor}`}>
              {session.phase}
            </span>
            <span className="text-sm text-gray-400">{session.session_key}</span>
          </div>
          <h3 className="text-lg font-medium mt-1">
            {session.feature_module && session.feature_name 
              ? `${session.feature_module}/${session.feature_name}`
              : 'General work'}
          </h3>
        </div>
        <div className="text-right text-sm text-gray-400">
          <div>{timeSince}</div>
          <div className={session.status === 'active' ? 'text-green-400' : 'text-gray-500'}>
            {session.status}
          </div>
        </div>
      </div>
      
      {session.current_task && (
        <div className="mt-3 p-2 bg-gray-800 rounded text-sm">
          <span className="text-gray-400">Current:</span> {session.current_task}
        </div>
      )}

      {session.questions_pending && Array.isArray(session.questions_pending) && session.questions_pending.length > 0 && (
        <div className="mt-3 p-2 bg-yellow-900/30 border border-yellow-700 rounded text-sm">
          <span className="text-yellow-400">⚠️ Questions pending:</span>
          <ul className="mt-1 list-disc list-inside">
            {(session.questions_pending as string[]).map((q, i) => (
              <li key={i} className="text-yellow-200">{q}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ActivityItem({ activity }: { activity: AgentActivity }) {
  const eventIcons: Record<string, string> = {
    'session_start': '🚀',
    'session_end': '🏁',
    'phase_change': '📍',
    'task_start': '▶️',
    'task_complete': '✅',
    'question': '❓',
    'answer': '💬',
    'error': '❌',
    'info': 'ℹ️',
  };

  const icon = eventIcons[activity.event_type] || '📝';
  const time = new Date(activity.created_at).toLocaleTimeString();

  return (
    <div className="text-sm border-l-2 border-gray-700 pl-3 py-1">
      <div className="flex items-center gap-2 text-gray-400">
        <span>{icon}</span>
        <span className="font-mono text-xs">{time}</span>
        <span className="text-gray-500">{activity.session_key}</span>
      </div>
      <div className="text-gray-200 mt-0.5">{activity.message}</div>
    </div>
  );
}

function getTimeSince(date: Date): string {
  const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
  
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}
