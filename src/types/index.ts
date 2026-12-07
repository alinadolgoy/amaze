export interface Exercise {
  id: string;
  name: string;
  weight: number;
  weightUnit: 'kg' | 'lbs';
  sets: number;
  reps: number;
  restDuration: number; // in seconds
  completedSets: (number | null)[]; // null means not done, 0-5 means reps completed
}

export interface WorkoutPreset {
  name: string;
  exercises: Omit<Exercise, 'completedSets'>[];
}

export type HostingProvider = 'vercel' | 'netlify' | 'cloudflare' | 'railway' | 'other' | 'none';
export type DatabaseProvider = 'supabase' | 'firebase' | 'railway' | 'postgres' | 'other' | 'none';
export type DomainProvider = 'squarespace' | 'cloudflare' | 'namecheap' | 'godaddy' | 'other' | 'none';
export type ProjectStatus = 'live' | 'building' | 'planning' | 'paused';

export interface ProjectDeployment {
  hostingProvider?: HostingProvider;
  productionUrl?: string;
  hostingDashboardUrl?: string;

  databaseProvider?: DatabaseProvider;
  databaseProjectRef?: string;
  databaseDashboardUrl?: string;

  domainProvider?: DomainProvider;
  customDomain?: string;
  domainDashboardUrl?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  githubUrl?: string;
  status?: ProjectStatus;
  deployment?: ProjectDeployment;
  createdAt: string;
}
