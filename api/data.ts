import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from './_utils/supabase.js';
import { authenticateRequest } from './_utils/auth.js';

type ResourceType = 'projects' | 'singularity' | 'planner' | 'preferences';

interface ProjectRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  github_url: string | null;
  status: string;
  deployment: Record<string, unknown> | null;
  created_at: string;
}

interface PlannerCardRow {
  id: string;
  user_id: string;
  task: string;
  duration: number;
  time_left: number;
  is_completed: boolean;
  created_at: string;
}

interface PreferencesRow {
  user_id: string;
  theme: 'dark' | 'light';
  selected_project_id: string | null;
  lift_presets: Record<string, unknown>;
  planner_notes: string;
}

function mapProject(row: ProjectRow) {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    githubUrl: row.github_url ?? undefined,
    status: row.status,
    deployment: row.deployment ?? {},
    createdAt: row.created_at
  };
}

function mapPlannerCard(row: PlannerCardRow) {
  return {
    id: row.id,
    task: row.task,
    duration: row.duration,
    timeLeft: row.time_left,
    isActive: false,
    isCompleted: row.is_completed
  };
}

function mapPreferences(row: PreferencesRow | null) {
  return {
    theme: (row?.theme === 'light' ? 'light' : 'dark') as 'dark' | 'light',
    selectedProjectId: row?.selected_project_id ?? null,
    liftPresets: (row?.lift_presets ?? {}) as Record<string, unknown>,
    plannerNotes: row?.planner_notes ?? ''
  };
}

function getQueryParam(req: VercelRequest, key: string): string | undefined {
  const val = req.query[key];
  if (Array.isArray(val)) return val[0];
  return typeof val === 'string' ? val : undefined;
}

async function handleProjects(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Failed to fetch projects:', error);
      return res.status(500).json({ error: 'Failed to fetch projects.' });
    }

    return res.status(200).json({ projects: (data as ProjectRow[]).map(mapProject) });
  }

  if (req.method === 'POST') {
    const { name, description, githubUrl, status, deployment } = (req.body || {}) as {
      name?: string;
      description?: string;
      githubUrl?: string;
      status?: string;
      deployment?: Record<string, unknown>;
    };

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required.' });
    }

    const { data, error } = await supabase
      .from('projects')
      .insert({
        user_id: userId,
        name: name.trim(),
        description: description ?? null,
        github_url: githubUrl ?? null,
        status: status || 'planning',
        deployment: deployment ?? {}
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create project:', error);
      return res.status(500).json({ error: 'Failed to create project.' });
    }

    return res.status(201).json({ project: mapProject(data as ProjectRow) });
  }

  if (req.method === 'PATCH') {
    const { id, name, description, githubUrl, status, deployment } = (req.body || {}) as {
      id?: string;
      name?: string;
      description?: string;
      githubUrl?: string;
      status?: string;
      deployment?: Record<string, unknown>;
    };

    if (!id) {
      return res.status(400).json({ error: 'Project id is required.' });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (name !== undefined) updates.name = name.trim();
    if (description !== undefined) updates.description = description;
    if (githubUrl !== undefined) updates.github_url = githubUrl;
    if (status !== undefined) updates.status = status;
    if (deployment !== undefined) updates.deployment = deployment;

    const { data, error } = await supabase
      .from('projects')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update project:', error);
      return res.status(500).json({ error: 'Failed to update project.' });
    }

    return res.status(200).json({ project: mapProject(data as ProjectRow) });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id') ?? (req.body as { id?: string } | undefined)?.id;
    if (!id) {
      return res.status(400).json({ error: 'Project id is required.' });
    }

    const { error } = await supabase
      .from('projects')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete project:', error);
      return res.status(500).json({ error: 'Failed to delete project.' });
    }

    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function handleSingularity(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('singularity_tasks')
      .select('id, text, completed, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch singularity tasks:', error);
      return res.status(500).json({ error: 'Failed to fetch tasks.' });
    }

    return res.status(200).json({ tasks: data || [] });
  }

  if (req.method === 'POST') {
    const { text } = (req.body || {}) as { text?: string };
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Task text is required.' });
    }

    const { data, error } = await supabase
      .from('singularity_tasks')
      .insert({
        user_id: userId,
        text: text.trim(),
        completed: false
      })
      .select('id, text, completed, created_at')
      .single();

    if (error) {
      console.error('Failed to create singularity task:', error);
      return res.status(500).json({ error: 'Failed to create task.' });
    }

    return res.status(201).json({ task: data });
  }

  if (req.method === 'PATCH') {
    const { id, completed, text } = (req.body || {}) as {
      id?: string;
      completed?: boolean;
      text?: string;
    };

    if (!id) {
      return res.status(400).json({ error: 'Task id is required.' });
    }

    const updates: Record<string, unknown> = {};
    if (typeof completed === 'boolean') updates.completed = completed;
    if (typeof text === 'string') updates.text = text.trim();

    const { data, error } = await supabase
      .from('singularity_tasks')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select('id, text, completed, created_at')
      .single();

    if (error) {
      console.error('Failed to update singularity task:', error);
      return res.status(500).json({ error: 'Failed to update task.' });
    }

    return res.status(200).json({ task: data });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id') ?? (req.body as { id?: string } | undefined)?.id;
    if (!id) {
      return res.status(400).json({ error: 'Task id is required.' });
    }

    const { error } = await supabase
      .from('singularity_tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete singularity task:', error);
      return res.status(500).json({ error: 'Failed to delete task.' });
    }

    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function handlePlanner(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const [cardsResult, prefsResult] = await Promise.all([
      supabase
        .from('planner_cards')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true }),
      supabase
        .from('user_preferences')
        .select('planner_notes')
        .eq('user_id', userId)
        .maybeSingle()
    ]);

    if (cardsResult.error) {
      console.error('Failed to fetch planner cards:', cardsResult.error);
      return res.status(500).json({ error: 'Failed to fetch planner cards.' });
    }

    if (prefsResult.error) {
      console.error('Failed to fetch planner notes:', prefsResult.error);
      return res.status(500).json({ error: 'Failed to fetch planner notes.' });
    }

    return res.status(200).json({
      cards: (cardsResult.data as PlannerCardRow[]).map(mapPlannerCard),
      nextSlotNotes: (prefsResult.data as { planner_notes?: string } | null)?.planner_notes ?? ''
    });
  }

  if (req.method === 'POST') {
    const { task, duration } = (req.body || {}) as { task?: string; duration?: number };
    if (!task || !task.trim()) {
      return res.status(400).json({ error: 'Card task is required.' });
    }

    const mins = typeof duration === 'number' && duration > 0 ? duration : 25;

    const { data, error } = await supabase
      .from('planner_cards')
      .insert({
        user_id: userId,
        task: task.trim(),
        duration: mins,
        time_left: mins * 60,
        is_completed: false
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create planner card:', error);
      return res.status(500).json({ error: 'Failed to create planner card.' });
    }

    return res.status(201).json({ card: mapPlannerCard(data as PlannerCardRow) });
  }

  if (req.method === 'PATCH') {
    const body = (req.body || {}) as {
      id?: string;
      task?: string;
      duration?: number;
      timeLeft?: number;
      isCompleted?: boolean;
      nextSlotNotes?: string;
    };

    if (body.nextSlotNotes !== undefined && !body.id) {
      const { error } = await supabase
        .from('user_preferences')
        .upsert(
          {
            user_id: userId,
            planner_notes: body.nextSlotNotes,
            updated_at: new Date().toISOString()
          },
          { onConflict: 'user_id' }
        );

      if (error) {
        console.error('Failed to update planner notes:', error);
        return res.status(500).json({ error: 'Failed to update planner notes.' });
      }

      return res.status(200).json({ nextSlotNotes: body.nextSlotNotes });
    }

    if (!body.id) {
      return res.status(400).json({ error: 'Card id is required.' });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.task !== undefined) updates.task = body.task;
    if (body.duration !== undefined) updates.duration = body.duration;
    if (body.timeLeft !== undefined) updates.time_left = body.timeLeft;
    if (body.isCompleted !== undefined) updates.is_completed = body.isCompleted;

    const { data, error } = await supabase
      .from('planner_cards')
      .update(updates)
      .eq('id', body.id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update planner card:', error);
      return res.status(500).json({ error: 'Failed to update planner card.' });
    }

    return res.status(200).json({ card: mapPlannerCard(data as PlannerCardRow) });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id') ?? (req.body as { id?: string } | undefined)?.id;
    if (!id) {
      return res.status(400).json({ error: 'Card id is required.' });
    }

    const { error } = await supabase
      .from('planner_cards')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete planner card:', error);
      return res.status(500).json({ error: 'Failed to delete planner card.' });
    }

    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function handlePreferences(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('user_preferences')
      .select('user_id, theme, selected_project_id, lift_presets, planner_notes')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch preferences:', error);
      return res.status(500).json({ error: 'Failed to fetch preferences.' });
    }

    return res.status(200).json({ preferences: mapPreferences((data as PreferencesRow | null) ?? null) });
  }

  if (req.method === 'PATCH') {
    const body = (req.body || {}) as {
      theme?: 'dark' | 'light';
      selectedProjectId?: string | null;
      liftPresets?: Record<string, unknown>;
      plannerNotes?: string;
    };

    const upsertPayload: Record<string, unknown> = {
      user_id: userId,
      updated_at: new Date().toISOString()
    };

    if (body.theme === 'dark' || body.theme === 'light') {
      upsertPayload.theme = body.theme;
    }
    if (body.selectedProjectId !== undefined) {
      upsertPayload.selected_project_id = body.selectedProjectId;
    }
    if (body.liftPresets !== undefined) {
      upsertPayload.lift_presets = body.liftPresets;
    }
    if (body.plannerNotes !== undefined) {
      upsertPayload.planner_notes = body.plannerNotes;
    }

    const { data, error } = await supabase
      .from('user_preferences')
      .upsert(upsertPayload, { onConflict: 'user_id' })
      .select('user_id, theme, selected_project_id, lift_presets, planner_notes')
      .single();

    if (error) {
      console.error('Failed to save preferences:', error);
      return res.status(500).json({ error: 'Failed to save preferences.' });
    }

    return res.status(200).json({ preferences: mapPreferences(data as PreferencesRow) });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await authenticateRequest(req, res);
  if (!user) return;

  const resource = getQueryParam(req, 'resource') as ResourceType | undefined;

  try {
    switch (resource) {
      case 'projects':
        return await handleProjects(req, res, user.id);
      case 'singularity':
        return await handleSingularity(req, res, user.id);
      case 'planner':
        return await handlePlanner(req, res, user.id);
      case 'preferences':
        return await handlePreferences(req, res, user.id);
      default:
        return res.status(400).json({ error: 'Invalid or missing resource parameter.' });
    }
  } catch (err: unknown) {
    console.error(`API data error (${resource ?? 'unknown'}):`, err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
