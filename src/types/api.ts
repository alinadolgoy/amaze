import type { Exercise, Project, AudioAccount, AudioBook, AudioBookLookupResult } from './index';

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

export interface OwlpostItem {
  headline: string;
  summary: string;
}

export interface OwlpostSection {
  id: string;
  category: string;
  items: OwlpostItem[];
}

export interface OwlpostContent {
  summary: string;
  sections: OwlpostSection[];
}

export interface OwlpostDelivery {
  id: string;
  delivery_date: string;
  content: OwlpostContent;
  email_count: number;
  created_at: string;
}

export interface OwlpostDeliveriesResponse {
  deliveries: OwlpostDelivery[];
}

export interface DismissOwlpostSectionResponse {
  ok: boolean;
  deliveryDeleted: boolean;
  deliveryId?: string;
  delivery?: OwlpostDelivery;
}

export interface DeleteOwlpostDeliveryResponse {
  ok: boolean;
  deletedId: string;
}

export interface SingularityTask {
  id: string;
  text: string;
  completed: boolean;
  created_at?: string;
}

export interface PlannerCard {
  id: string;
  task: string;
  duration: number;
  timeLeft: number;
  isActive: boolean;
  isCompleted: boolean;
}

export interface UserPreferences {
  theme: 'dark' | 'light';
  selectedProjectId: string | null;
  liftPresets: Record<string, Exercise[]>;
  plannerNotes: string;
}

export interface ProjectsResponse {
  projects: Project[];
}

export interface ProjectResponse {
  project: Project;
}

export interface SingularityTasksResponse {
  tasks: SingularityTask[];
}

export interface SingularityTaskResponse {
  task: SingularityTask;
}

export interface PlannerDataResponse {
  cards: PlannerCard[];
  nextSlotNotes: string;
}

export interface PlannerCardResponse {
  card: PlannerCard;
}

export interface PreferencesResponse {
  preferences: UserPreferences;
}

export interface AudioAccountsResponse {
  accounts: AudioAccount[];
}

export interface AudioAccountResponse {
  account: AudioAccount;
}

export interface AudioBooksResponse {
  books: AudioBook[];
}

export interface AudioBookResponse {
  book: AudioBook;
}

export interface AudioBookSearchResponse {
  results: AudioBookLookupResult[];
}
