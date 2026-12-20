import { api } from '../api';

export type ActivityType =
  | 'RUNNING'
  | 'CYCLING'
  | 'WEIGHT_TRAINING'
  | 'YOGA'
  | 'SWIMMING'
  | 'CARDIO'
  | string;

export interface CreateWorkoutInput {
  activity_type: ActivityType;
  duration_minutes: number;
  burned_kcal: number;
  date: string;
}

export interface Workout extends CreateWorkoutInput {
  id: string;
  user_id?: string;
  logged_at?: string;
}

export interface WorkoutGoalInput {
  target_days: 7 | 14 | 30;
}

export const workoutService = {
  createWorkout: (dto: CreateWorkoutInput) => api.post<Workout>('/workouts', dto),
  getWorkouts: (date: string, signal?: AbortSignal) =>
    api.get<Workout[]>(
      `/workouts?date=${encodeURIComponent(date)}`,
      true,
      signal,
    ),
  deleteWorkout: (id: string) =>
    api.delete<{ message: string }>(`/workouts/${id}`),
  suggest: (query: Record<string, string | number | undefined> = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) params.set(key, String(value));
    });
    const suffix = params.toString();
    return api.get<Record<string, unknown>>(`/workouts/suggest${suffix ? `?${suffix}` : ''}`);
  },
  listTemplates: (activityType?: ActivityType) =>
    api.get<Record<string, unknown>[]>(`/workouts/templates${activityType ? `?activity_type=${encodeURIComponent(activityType)}` : ''}`),
  getTemplate: (code: string) => api.get<Record<string, unknown>>(`/workouts/templates/${encodeURIComponent(code)}`),
  getStreak: () => api.get<Record<string, unknown>>('/workouts/streak'),
  createGoal: (dto: WorkoutGoalInput) => api.post<Record<string, unknown>>('/workouts/goals', dto),
  getCurrentGoal: () => api.get<Record<string, unknown>>('/workouts/goals/current'),
  listGoals: () => api.get<Record<string, unknown>[]>('/workouts/goals'),
  uploadMedia: (workoutId: string, file: { uri: string; name: string; type: string }) => {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    return api.post<Record<string, unknown>>(`/workouts/${encodeURIComponent(workoutId)}/media`, form);
  },
  attachMediaLink: (workoutId: string, media_url: string) =>
    api.post<Record<string, unknown>>(`/workouts/${encodeURIComponent(workoutId)}/media-link`, { media_url }),
  markViewed: (workoutId: string) =>
    api.post<Record<string, unknown>>(`/workouts/${encodeURIComponent(workoutId)}/viewed`),
};
