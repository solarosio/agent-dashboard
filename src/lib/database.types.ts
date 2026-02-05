export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      agent_sessions: {
        Row: {
          id: string;
          session_key: string;
          feature_module: string | null;
          feature_name: string | null;
          phase: string;
          status: string;
          started_at: string;
          last_activity: string;
          current_task: string | null;
          questions_pending: Json | null;
          metadata: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_key: string;
          feature_module?: string | null;
          feature_name?: string | null;
          phase?: string;
          status?: string;
          started_at?: string;
          last_activity?: string;
          current_task?: string | null;
          questions_pending?: Json | null;
          metadata?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_key?: string;
          feature_module?: string | null;
          feature_name?: string | null;
          phase?: string;
          status?: string;
          started_at?: string;
          last_activity?: string;
          current_task?: string | null;
          questions_pending?: Json | null;
          metadata?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      agent_activity: {
        Row: {
          id: string;
          session_key: string;
          event_type: string;
          message: string;
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_key: string;
          event_type: string;
          message: string;
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          session_key?: string;
          event_type?: string;
          message?: string;
          metadata?: Json | null;
          created_at?: string;
        };
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}

export type AgentSession = Database['public']['Tables']['agent_sessions']['Row'];
export type AgentActivity = Database['public']['Tables']['agent_activity']['Row'];
