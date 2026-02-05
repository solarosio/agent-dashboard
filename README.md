# Agent Dashboard

Real-time visibility into AI agent work for solarOS development.

## Features

- 🔴 Live session tracking (what agents are working on)
- 📋 Activity feed (real-time updates)
- ❓ Question/answer visibility
- 📊 Phase tracking (planning, building, reviewing)

## Setup

### 1. Create Supabase Project

Create a new Supabase project and run the schema:

```sql
-- Copy contents of supabase-schema.sql and run in SQL editor
```

### 2. Configure Environment

```bash
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
```

### 3. Run Development Server

```bash
pnpm dev
```

### 4. Deploy to Vercel

```bash
vercel
```

## API Endpoints

### Sessions

- `GET /api/sessions` - List all sessions
- `POST /api/sessions` - Create/update a session
- `DELETE /api/sessions?session_key=xxx` - End a session

### Activity

- `GET /api/activity` - List recent activity
- `GET /api/activity?session_key=xxx` - Activity for specific session
- `POST /api/activity` - Log an activity

## Usage from OpenClaw

When starting work on a feature:

```bash
curl -X POST https://agent-dashboard.vercel.app/api/sessions \
  -H "Content-Type: application/json" \
  -d '{
    "session_key": "dot-main",
    "feature_module": "field-service",
    "feature_name": "work-order-crud",
    "phase": "building",
    "status": "active",
    "current_task": "Creating WorkOrder API routes"
  }'
```

Log activity:

```bash
curl -X POST https://agent-dashboard.vercel.app/api/activity \
  -H "Content-Type: application/json" \
  -d '{
    "session_key": "dot-main",
    "event_type": "task_complete",
    "message": "Finished WorkOrder CRUD API"
  }'
```
