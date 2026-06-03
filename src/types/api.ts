import type { Exercise } from './index';

export interface User {
  id: string;
  email: string;
}

export interface LoginResponse {
  message: string;
  user: User;
}

export interface SessionResponse {
  authenticated: boolean;
  user?: User;
  error?: string;
}

export interface LogoutResponse {
  message: string;
}

export interface ActiveWorkout {
  id: string;
  user_id: string;
  preset_name: string;
  status: 'active' | 'completed';
  active_state: { exercises: Exercise[] } | null;
  created_at: string;
  completed_at?: string | null;
}

export interface ActiveWorkoutResponse {
  activeWorkout: ActiveWorkout | null;
  message?: string;
}

export interface StartWorkoutResponse {
  activeWorkout: ActiveWorkout;
  message?: string;
}

export interface SyncWorkoutResponse {
  success: boolean;
  message: string;
}

export interface FinishWorkoutResponse {
  success: boolean;
  message: string;
}

export interface WorkoutHistoryItem {
  id: string;
  preset_name: string;
  completed_at: string;
  created_at: string;
  workout_exercises: Array<{
    id: string;
    name: string;
    weight: number;
    weight_unit: 'kg' | 'lbs';
    sets: number;
    reps: number;
    completed_sets: (number | null)[];
  }>;
}

export interface WorkoutHistoryResponse {
  history: WorkoutHistoryItem[];
}
