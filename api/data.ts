import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from './_utils/supabase.js';
import { authenticateRequest } from './_utils/auth.js';

type ResourceType =
  | 'projects'
  | 'singularity'
  | 'planner'
  | 'preferences'
  | 'audio-accounts'
  | 'audio-books'
  | 'audio-search';

const VALID_AUDIO_SOURCE_TYPES = new Set(['audible', 'phone', 'google_drive', 'other']);
const VALID_AUDIO_BOOK_STATUSES = new Set(['unread', 'currently_reading', 'read']);
const MAX_COVER_URL_LENGTH = 500_000;

interface AudioAccountRow {
  id: string;
  user_id: string;
  name: string;
  source_type: string;
  is_active: boolean;
  notes: string | null;
  sort_order: number;
  created_at: string;
}

interface AudioBookRow {
  id: string;
  user_id: string;
  account_id: string;
  title: string;
  author: string;
  release_date: string | null;
  cover_url: string | null;
  status: string;
  created_at: string;
}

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

function mapAudioAccount(row: AudioAccountRow) {
  return {
    id: row.id,
    name: row.name,
    sourceType: VALID_AUDIO_SOURCE_TYPES.has(row.source_type) ? row.source_type : 'audible',
    isActive: row.is_active,
    notes: row.notes ?? undefined,
    sortOrder: row.sort_order,
    createdAt: row.created_at
  };
}

function mapAudioBook(row: AudioBookRow) {
  return {
    id: row.id,
    accountId: row.account_id,
    title: row.title,
    author: row.author,
    releaseDate: row.release_date ?? undefined,
    coverUrl: row.cover_url ?? undefined,
    status: VALID_AUDIO_BOOK_STATUSES.has(row.status) ? row.status : 'unread',
    createdAt: row.created_at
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

async function handleAudioAccounts(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('audio_accounts')
      .select('*')
      .eq('user_id', userId)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Failed to fetch audio accounts:', error);
      return res.status(500).json({ error: 'Failed to fetch audio accounts.' });
    }

    return res.status(200).json({ accounts: (data as AudioAccountRow[]).map(mapAudioAccount) });
  }

  if (req.method === 'POST') {
    const { name, sourceType, isActive, notes, sortOrder } = (req.body || {}) as {
      name?: string;
      sourceType?: string;
      isActive?: boolean;
      notes?: string;
      sortOrder?: number;
    };

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Account name is required.' });
    }

    const validSourceType =
      sourceType && VALID_AUDIO_SOURCE_TYPES.has(sourceType) ? sourceType : 'audible';

    const { data, error } = await supabase
      .from('audio_accounts')
      .insert({
        user_id: userId,
        name: name.trim(),
        source_type: validSourceType,
        is_active: typeof isActive === 'boolean' ? isActive : true,
        notes: typeof notes === 'string' && notes.trim() ? notes.trim() : null,
        sort_order: typeof sortOrder === 'number' && Number.isFinite(sortOrder) ? Math.trunc(sortOrder) : 0
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create audio account:', error);
      return res.status(500).json({ error: 'Failed to create audio account.' });
    }

    return res.status(201).json({ account: mapAudioAccount(data as AudioAccountRow) });
  }

  if (req.method === 'PATCH') {
    const { id, name, sourceType, isActive, notes, sortOrder } = (req.body || {}) as {
      id?: string;
      name?: string;
      sourceType?: string;
      isActive?: boolean;
      notes?: string | null;
      sortOrder?: number;
    };

    if (!id) {
      return res.status(400).json({ error: 'Account id is required.' });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({ error: 'Account name cannot be empty.' });
      }
      updates.name = name.trim();
    }
    if (sourceType !== undefined) {
      if (!VALID_AUDIO_SOURCE_TYPES.has(sourceType)) {
        return res.status(400).json({ error: 'Invalid source type.' });
      }
      updates.source_type = sourceType;
    }
    if (typeof isActive === 'boolean') {
      updates.is_active = isActive;
    }
    if (notes !== undefined) {
      updates.notes = typeof notes === 'string' && notes.trim() ? notes.trim() : null;
    }
    if (typeof sortOrder === 'number' && Number.isFinite(sortOrder)) {
      updates.sort_order = Math.trunc(sortOrder);
    }

    const { data, error } = await supabase
      .from('audio_accounts')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update audio account:', error);
      return res.status(500).json({ error: 'Failed to update audio account.' });
    }

    return res.status(200).json({ account: mapAudioAccount(data as AudioAccountRow) });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id') ?? (req.body as { id?: string } | undefined)?.id;
    if (!id) {
      return res.status(400).json({ error: 'Account id is required.' });
    }

    const { error } = await supabase
      .from('audio_accounts')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete audio account:', error);
      return res.status(500).json({ error: 'Failed to delete audio account.' });
    }

    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

async function verifyAudioAccountOwnership(accountId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('audio_accounts')
    .select('id')
    .eq('id', accountId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.error('Failed to verify audio account ownership:', error);
    return false;
  }

  return Boolean(data);
}

async function handleAudioBooks(req: VercelRequest, res: VercelResponse, userId: string) {
  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('audio_books')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch audio books:', error);
      return res.status(500).json({ error: 'Failed to fetch audio books.' });
    }

    return res.status(200).json({ books: (data as AudioBookRow[]).map(mapAudioBook) });
  }

  if (req.method === 'POST') {
    const { accountId, title, author, releaseDate, coverUrl, status } = (req.body || {}) as {
      accountId?: string;
      title?: string;
      author?: string;
      releaseDate?: string;
      coverUrl?: string;
      status?: string;
    };

    if (!accountId) {
      return res.status(400).json({ error: 'Account id is required.' });
    }
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Book title is required.' });
    }

    const ownsAccount = await verifyAudioAccountOwnership(accountId, userId);
    if (!ownsAccount) {
      return res.status(404).json({ error: 'Selected account not found.' });
    }

    const trimmedCoverUrl = typeof coverUrl === 'string' && coverUrl.trim() ? coverUrl.trim() : null;
    if (trimmedCoverUrl && trimmedCoverUrl.length > MAX_COVER_URL_LENGTH) {
      return res.status(400).json({ error: 'Cover image is too large.' });
    }

    const validStatus = status && VALID_AUDIO_BOOK_STATUSES.has(status) ? status : 'unread';

    const { data, error } = await supabase
      .from('audio_books')
      .insert({
        user_id: userId,
        account_id: accountId,
        title: title.trim(),
        author: typeof author === 'string' ? author.trim() : '',
        release_date: typeof releaseDate === 'string' && releaseDate.trim() ? releaseDate.trim() : null,
        cover_url: trimmedCoverUrl,
        status: validStatus
      })
      .select()
      .single();

    if (error) {
      console.error('Failed to create audio book:', error);
      return res.status(500).json({ error: 'Failed to create audio book.' });
    }

    return res.status(201).json({ book: mapAudioBook(data as AudioBookRow) });
  }

  if (req.method === 'PATCH') {
    const { id, accountId, title, author, releaseDate, coverUrl, status } = (req.body || {}) as {
      id?: string;
      accountId?: string;
      title?: string;
      author?: string;
      releaseDate?: string | null;
      coverUrl?: string | null;
      status?: string;
    };

    if (!id) {
      return res.status(400).json({ error: 'Book id is required.' });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    if (accountId !== undefined) {
      const ownsAccount = await verifyAudioAccountOwnership(accountId, userId);
      if (!ownsAccount) {
        return res.status(404).json({ error: 'Selected account not found.' });
      }
      updates.account_id = accountId;
    }
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ error: 'Book title cannot be empty.' });
      }
      updates.title = title.trim();
    }
    if (author !== undefined) {
      updates.author = typeof author === 'string' ? author.trim() : '';
    }
    if (releaseDate !== undefined) {
      updates.release_date = typeof releaseDate === 'string' && releaseDate.trim() ? releaseDate.trim() : null;
    }
    if (coverUrl !== undefined) {
      const trimmedCoverUrl = typeof coverUrl === 'string' && coverUrl.trim() ? coverUrl.trim() : null;
      if (trimmedCoverUrl && trimmedCoverUrl.length > MAX_COVER_URL_LENGTH) {
        return res.status(400).json({ error: 'Cover image is too large.' });
      }
      updates.cover_url = trimmedCoverUrl;
    }
    if (status !== undefined) {
      if (!VALID_AUDIO_BOOK_STATUSES.has(status)) {
        return res.status(400).json({ error: 'Invalid book status.' });
      }
      updates.status = status;
    }

    const { data, error } = await supabase
      .from('audio_books')
      .update(updates)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      console.error('Failed to update audio book:', error);
      return res.status(500).json({ error: 'Failed to update audio book.' });
    }

    return res.status(200).json({ book: mapAudioBook(data as AudioBookRow) });
  }

  if (req.method === 'DELETE') {
    const id = getQueryParam(req, 'id') ?? (req.body as { id?: string } | undefined)?.id;
    if (!id) {
      return res.status(400).json({ error: 'Book id is required.' });
    }

    const { error } = await supabase
      .from('audio_books')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (error) {
      console.error('Failed to delete audio book:', error);
      return res.status(500).json({ error: 'Failed to delete audio book.' });
    }

    return res.status(200).json({ ok: true, deletedId: id });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}

interface ItunesSearchResultItem {
  collectionName?: string;
  artistName?: string;
  releaseDate?: string;
  artworkUrl100?: string;
}

interface OpenLibraryDoc {
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
}

interface AudioLookupResultItem {
  title: string;
  author: string;
  releaseDate: string;
  coverUrl: string;
  source: 'itunes' | 'openlibrary';
}

async function handleAudioSearch(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const q = (getQueryParam(req, 'q') ?? '').trim();
  const author = (getQueryParam(req, 'author') ?? '').trim();

  if (!q) {
    return res.status(400).json({ error: 'Search query (q) is required.' });
  }

  const term = author ? `${q} ${author}` : q;
  const itunesUrl = `https://itunes.apple.com/search?media=audiobook&entity=audiobook&limit=8&term=${encodeURIComponent(term)}`;
  const openLibraryUrl = `https://openlibrary.org/search.json?limit=6&fields=title,author_name,first_publish_year,cover_i&q=${encodeURIComponent(term)}`;

  const [itunesRes, openLibraryRes] = await Promise.allSettled([
    fetch(itunesUrl, { signal: AbortSignal.timeout(6000) }),
    fetch(openLibraryUrl, { signal: AbortSignal.timeout(6000) })
  ]);

  const combined: AudioLookupResultItem[] = [];

  if (itunesRes.status === 'fulfilled' && itunesRes.value.ok) {
    try {
      const payload = (await itunesRes.value.json()) as { results?: ItunesSearchResultItem[] };
      for (const item of payload.results ?? []) {
        if (!item.collectionName || !item.artworkUrl100) continue;
        const cleanTitle = item.collectionName.replace(/\s*\((Unabridged|Abridged)\)\s*$/i, '').trim();
        const isoDate =
          typeof item.releaseDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(item.releaseDate)
            ? item.releaseDate.slice(0, 10)
            : '';
        combined.push({
          title: cleanTitle || item.collectionName,
          author: (item.artistName ?? '').trim(),
          releaseDate: isoDate,
          coverUrl: item.artworkUrl100.replace(/\d+x\d+bb\./, '600x600bb.'),
          source: 'itunes'
        });
      }
    } catch (err) {
      console.warn('Failed to parse iTunes search response:', err);
    }
  }

  if (openLibraryRes.status === 'fulfilled' && openLibraryRes.value.ok) {
    try {
      const payload = (await openLibraryRes.value.json()) as { docs?: OpenLibraryDoc[] };
      for (const doc of payload.docs ?? []) {
        if (!doc.title || typeof doc.cover_i !== 'number') continue;
        combined.push({
          title: doc.title.trim(),
          author: (doc.author_name?.[0] ?? '').trim(),
          releaseDate: typeof doc.first_publish_year === 'number' ? String(doc.first_publish_year) : '',
          coverUrl: `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`,
          source: 'openlibrary'
        });
      }
    } catch (err) {
      console.warn('Failed to parse Open Library search response:', err);
    }
  }

  const seenCovers = new Set<string>();
  const results: AudioLookupResultItem[] = [];
  for (const item of combined) {
    if (seenCovers.has(item.coverUrl)) continue;
    seenCovers.add(item.coverUrl);
    results.push(item);
  }

  return res.status(200).json({ results });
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
      case 'audio-accounts':
        return await handleAudioAccounts(req, res, user.id);
      case 'audio-books':
        return await handleAudioBooks(req, res, user.id);
      case 'audio-search':
        return await handleAudioSearch(req, res);
      default:
        return res.status(400).json({ error: 'Invalid or missing resource parameter.' });
    }
  } catch (err: unknown) {
    console.error(`API data error (${resource ?? 'unknown'}):`, err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
