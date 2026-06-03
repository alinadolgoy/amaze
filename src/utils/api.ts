import type {
  LoginResponse,
  SessionResponse,
  LogoutResponse,
  ActiveWorkoutResponse,
  StartWorkoutResponse,
  SyncWorkoutResponse,
  FinishWorkoutResponse,
  WorkoutHistoryResponse
} from '../types/api';
import type { Exercise } from '../types';

const API_BASE_URL = 'http://localhost:5050/api';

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
