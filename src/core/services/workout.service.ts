import { api } from '../api';

export type ActivityType =
  | 'RUNNING'
  | 'CYCLING'
  | 'WEIGHT_LIFTING'
  | 'YOGA'
  | 'SWIMMING'
  | 'CARDIO'
  | 'WEIGHT_TRAINING'
  | string;

export type WorkoutDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | string;

export interface ExerciseTemplate {
  id: string;
  code: string;
  activity_type: ActivityType;
  name_vi: string;
  name_en?: string | null;
  muscle_groups?: string[] | null;
  difficulty?: WorkoutDifficulty | null;
  default_duration_minutes?: number | null;
  demo_video_url?: string | null;
  demo_video_duration?: string | null;
  cover_emoji?: string | null;
  is_active?: boolean;
  description?: string | null;
}

export interface CreateWorkoutInput {
  activity_type: ActivityType;
  duration_minutes: number;
  burned_kcal?: number;
  date: string;
  template_id?: string;
  media_url?: string;
  media_type?: 'youtube';
}

export interface Workout {
  id: string;
  user_id?: string;
  activity_type: ActivityType;
  duration_minutes: number;
  burned_kcal: number;
  date: string;
  logged_at?: string;
  template_id?: string | null;
  template?: ExerciseTemplate | null;
  activity?: string | null;
  name?: string | null;
  media_url?: string | null;
  media_type?: string | null;
}

export interface WorkoutGoalInput {
  target_days: 7 | 14 | 30;
}

export const workoutService = {
  createWorkout: (dto: CreateWorkoutInput) =>
    api.post<Workout>('/workouts', dto),
  getWorkouts: (date: string, signal?: AbortSignal) =>
    api.get<Workout[]>(
      `/workouts?date=${encodeURIComponent(date)}`,
      true,
      signal,
    ),
  deleteWorkout: (id: string) =>
    api.delete<{ message: string }>(`/workouts/${encodeURIComponent(id)}`),
  suggest: (query: Record<string, string | number | undefined> = {}) => {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) params.set(key, String(value));
    });
    const suffix = params.toString();
    return api.get<Record<string, unknown>>(
      `/workouts/suggest${suffix ? `?${suffix}` : ''}`,
    );
  },
  listTemplates: (activityType?: ActivityType, signal?: AbortSignal) =>
    api.get<ExerciseTemplate[]>(
      `/workouts/templates${
        activityType
          ? `?activity_type=${encodeURIComponent(activityType)}`
          : ''
      }`,
      true,
      signal,
    ),
  getTemplate: (code: string, signal?: AbortSignal) =>
    api.get<ExerciseTemplate>(
      `/workouts/templates/${encodeURIComponent(code)}`,
      true,
      signal,
    ),
  getStreak: () => api.get<Record<string, unknown>>('/workouts/streak'),
  createGoal: (dto: WorkoutGoalInput) =>
    api.post<Record<string, unknown>>('/workouts/goals', dto),
  getCurrentGoal: () =>
    api.get<Record<string, unknown>>('/workouts/goals/current'),
  listGoals: () => api.get<Record<string, unknown>[]>('/workouts/goals'),
  uploadMedia: (
    workoutId: string,
    file: { uri: string; name: string; type: string },
  ) => {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    return api.post<Record<string, unknown>>(
      `/workouts/${encodeURIComponent(workoutId)}/media`,
      form,
    );
  },
  attachMediaLink: (workoutId: string, media_url: string) =>
    api.post<Record<string, unknown>>(
      `/workouts/${encodeURIComponent(workoutId)}/media-link`,
      { media_url },
    ),
  markViewed: (workoutId: string) =>
    api.post<Record<string, unknown>>(
      `/workouts/${encodeURIComponent(workoutId)}/viewed`,
    ),
};
