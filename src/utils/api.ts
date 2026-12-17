import type {
  LoginResponse,
  SessionResponse,
  LogoutResponse,
  ActiveWorkoutResponse,
  StartWorkoutResponse,
  SyncWorkoutResponse,
  FinishWorkoutResponse,
  WorkoutHistoryResponse,
  OwlpostDeliveriesResponse,
  DismissOwlpostSectionResponse,
  DeleteOwlpostDeliveryResponse,
  ProjectsResponse,
  ProjectResponse,
  SingularityTasksResponse,
  SingularityTaskResponse,
  PlannerDataResponse,
  PlannerCardResponse,
  PreferencesResponse,
  UserPreferences,
  AudioAccountsResponse,
  AudioAccountResponse,
  AudioBooksResponse,
  AudioBookResponse,
  AudioBookSearchResponse
} from '../types/api';
import type { Exercise, Project, AudioAccount, AudioBook } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Perform login request
 */
export async function loginApi(email: string, password: string): Promise<LoginResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ email, password })
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Login failed.');
  }

  return data as LoginResponse;
}

/**
 * Perform logout request
 */
export async function logoutApi(): Promise<LogoutResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/logout`, {
    method: 'POST',
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Logout failed.');
  }

  return data as LogoutResponse;
}

/**
 * Check active session request
 */
export async function checkSessionApi(): Promise<SessionResponse> {
  const response = await fetch(`${API_BASE_URL}/auth/session`, {
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok && response.status !== 401) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to verify session.');
  }

  return data as SessionResponse;
}

/**
 * GET /api/lift/active
 */
export async function getActiveWorkoutApi(): Promise<ActiveWorkoutResponse> {
  const response = await fetch(`${API_BASE_URL}/lift/active`, {
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to fetch active workout.');
  }

  return data as ActiveWorkoutResponse;
}

/**
 * POST /api/lift/start
 */
export async function startWorkoutApi(presetName: string, initialExercises: Exercise[]): Promise<StartWorkoutResponse> {
  const response = await fetch(`${API_BASE_URL}/lift/start`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ presetName, initialExercises })
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to start workout.');
  }

  return data as StartWorkoutResponse;
}

/**
 * POST /api/lift/sync
 */
export async function syncWorkoutApi(workoutId: string, exercises: Exercise[]): Promise<SyncWorkoutResponse> {
  const response = await fetch(`${API_BASE_URL}/lift/sync`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ workoutId, exercises })
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to sync workout state.');
  }

  return data as SyncWorkoutResponse;
}

/**
 * POST /api/lift/finish
 */
export async function finishWorkoutApi(workoutId: string, exercises: Exercise[]): Promise<FinishWorkoutResponse> {
  const response = await fetch(`${API_BASE_URL}/lift/finish`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ workoutId, exercises })
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to finish workout.');
  }

  return data as FinishWorkoutResponse;
}

/**
 * GET /api/lift/history
 */
export async function getWorkoutHistoryApi(): Promise<WorkoutHistoryResponse> {
  const response = await fetch(`${API_BASE_URL}/lift/history`, {
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to fetch workout history.');
  }

  return data as WorkoutHistoryResponse;
}

/**
 * GET /api/owlpost
 */
export async function getOwlpostDeliveriesApi(): Promise<OwlpostDeliveriesResponse> {
  const response = await fetch(`${API_BASE_URL}/owlpost`, {
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to fetch Owlpost deliveries.');
  }

  return data as OwlpostDeliveriesResponse;
}

/**
 * DELETE /api/owlpost/section — mark a single section as done reading
 */
export async function dismissOwlpostSectionApi(
  deliveryId: string,
  sectionId: string
): Promise<DismissOwlpostSectionResponse> {
  const response = await fetch(`${API_BASE_URL}/owlpost/section`, {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({ deliveryId, sectionId })
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to mark section as done.');
  }

  return data as DismissOwlpostSectionResponse;
}

/**
 * DELETE /api/owlpost?id=... — mark an entire day's delivery as done reading
 */
export async function deleteOwlpostDeliveryApi(
  deliveryId: string
): Promise<DeleteOwlpostDeliveryResponse> {
  const response = await fetch(`${API_BASE_URL}/owlpost?id=${encodeURIComponent(deliveryId)}`, {
    method: 'DELETE',
    credentials: 'include'
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || 'Failed to mark day as done.');
  }

  return data as DeleteOwlpostDeliveryResponse;
}

async function requestDataApi<T>(
  resource:
    | 'projects'
    | 'singularity'
    | 'planner'
    | 'preferences'
    | 'audio-accounts'
    | 'audio-books'
    | 'audio-search',
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    id?: string;
    query?: Record<string, string>;
    body?: unknown;
    errorMessage?: string;
  }
): Promise<T> {
  const params = new URLSearchParams({ resource });
  if (options?.id) {
    params.set('id', options.id);
  }
  if (options?.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value) params.set(key, value);
    }
  }

  const response = await fetch(`${API_BASE_URL}/data?${params.toString()}`, {
    method: options?.method ?? 'GET',
    headers: options?.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    credentials: 'include',
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined
  });

  const data: unknown = await response.json();

  if (!response.ok) {
    const err = data as { error?: string };
    throw new Error(err.error || options?.errorMessage || `Failed to ${options?.method ?? 'GET'} ${resource}.`);
  }

  return data as T;
}

// --- PROJECTS API ---
export const getProjectsApi = () =>
  requestDataApi<ProjectsResponse>('projects', { errorMessage: 'Failed to fetch projects.' });

export const createProjectApi = (project: Omit<Project, 'id' | 'createdAt'>) =>
  requestDataApi<ProjectResponse>('projects', {
    method: 'POST',
    body: project,
    errorMessage: 'Failed to create project.'
  });

export const updateProjectApi = (id: string, project: Partial<Omit<Project, 'id' | 'createdAt'>>) =>
  requestDataApi<ProjectResponse>('projects', {
    method: 'PATCH',
    body: { id, ...project },
    errorMessage: 'Failed to update project.'
  });

export const deleteProjectApi = (id: string) =>
  requestDataApi<{ ok: boolean; deletedId: string }>('projects', {
    method: 'DELETE',
    id,
    errorMessage: 'Failed to delete project.'
  });

// --- SINGULARITY API ---
export const getSingularityTasksApi = () =>
  requestDataApi<SingularityTasksResponse>('singularity', { errorMessage: 'Failed to fetch tasks.' });

export const createSingularityTaskApi = (text: string) =>
  requestDataApi<SingularityTaskResponse>('singularity', {
    method: 'POST',
    body: { text },
    errorMessage: 'Failed to add task.'
  });

export const updateSingularityTaskApi = (id: string, updates: { completed?: boolean; text?: string }) =>
  requestDataApi<SingularityTaskResponse>('singularity', {
    method: 'PATCH',
    body: { id, ...updates },
    errorMessage: 'Failed to update task.'
  });

export const deleteSingularityTaskApi = (id: string) =>
  requestDataApi<{ ok: boolean; deletedId: string }>('singularity', {
    method: 'DELETE',
    id,
    errorMessage: 'Failed to delete task.'
  });

// --- PLANNER API ---
export const getPlannerDataApi = () =>
  requestDataApi<PlannerDataResponse>('planner', { errorMessage: 'Failed to fetch planner data.' });

export const createPlannerCardApi = (task: string, duration: number) =>
  requestDataApi<PlannerCardResponse>('planner', {
    method: 'POST',
    body: { task, duration },
    errorMessage: 'Failed to create focus block.'
  });

export const updatePlannerCardApi = (
  id: string,
  updates: { task?: string; duration?: number; timeLeft?: number; isCompleted?: boolean }
) =>
  requestDataApi<PlannerCardResponse>('planner', {
    method: 'PATCH',
    body: { id, ...updates },
    errorMessage: 'Failed to update focus block.'
  });

export const deletePlannerCardApi = (id: string) =>
  requestDataApi<{ ok: boolean; deletedId: string }>('planner', {
    method: 'DELETE',
    id,
    errorMessage: 'Failed to delete focus block.'
  });

export const updatePlannerNotesApi = (nextSlotNotes: string) =>
  requestDataApi<{ nextSlotNotes: string }>('planner', {
    method: 'PATCH',
    body: { nextSlotNotes },
    errorMessage: 'Failed to save notes.'
  });

// --- USER PREFERENCES API ---
export const getPreferencesApi = () =>
  requestDataApi<PreferencesResponse>('preferences', { errorMessage: 'Failed to fetch preferences.' });

export const updatePreferencesApi = (updates: Partial<UserPreferences>) =>
  requestDataApi<PreferencesResponse>('preferences', {
    method: 'PATCH',
    body: updates,
    errorMessage: 'Failed to save preferences.'
  });

// --- AUDIO LIBRARY API ---
export const getAudioAccountsApi = () =>
  requestDataApi<AudioAccountsResponse>('audio-accounts', {
    errorMessage: 'Failed to fetch audio accounts.'
  });

export const createAudioAccountApi = (
  account: Omit<AudioAccount, 'id' | 'createdAt' | 'sortOrder'> & { sortOrder?: number }
) =>
  requestDataApi<AudioAccountResponse>('audio-accounts', {
    method: 'POST',
    body: account,
    errorMessage: 'Failed to create audio source.'
  });

export const updateAudioAccountApi = (
  id: string,
  updates: Partial<Omit<AudioAccount, 'id' | 'createdAt'>>
) =>
  requestDataApi<AudioAccountResponse>('audio-accounts', {
    method: 'PATCH',
    body: { id, ...updates },
    errorMessage: 'Failed to update audio source.'
  });

export const deleteAudioAccountApi = (id: string) =>
  requestDataApi<{ ok: boolean; deletedId: string }>('audio-accounts', {
    method: 'DELETE',
    id,
    errorMessage: 'Failed to delete audio source.'
  });

export const getAudioBooksApi = () =>
  requestDataApi<AudioBooksResponse>('audio-books', {
    errorMessage: 'Failed to fetch audiobooks.'
  });

export const createAudioBookApi = (book: Omit<AudioBook, 'id' | 'createdAt'>) =>
  requestDataApi<AudioBookResponse>('audio-books', {
    method: 'POST',
    body: book,
    errorMessage: 'Failed to add audiobook.'
  });

export const updateAudioBookApi = (
  id: string,
  updates: Partial<Omit<AudioBook, 'id' | 'createdAt'>>
) =>
  requestDataApi<AudioBookResponse>('audio-books', {
    method: 'PATCH',
    body: { id, ...updates },
    errorMessage: 'Failed to update audiobook.'
  });

export const deleteAudioBookApi = (id: string) =>
  requestDataApi<{ ok: boolean; deletedId: string }>('audio-books', {
    method: 'DELETE',
    id,
    errorMessage: 'Failed to delete audiobook.'
  });

export const searchAudioBooksApi = (title: string, author?: string) => {
  const query: Record<string, string> = { q: title.trim() };
  if (author && author.trim()) {
    query.author = author.trim();
  }
  return requestDataApi<AudioBookSearchResponse>('audio-search', {
    query,
    errorMessage: 'Failed to search for audiobook cover.'
  });
};
