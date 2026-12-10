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

export const workoutService = {
  createWorkout: (dto: CreateWorkoutInput) => api.post<Workout>('/workouts', dto),
  getWorkouts: (date: string) =>
    api.get<Workout[]>(`/workouts?date=${encodeURIComponent(date)}`),
  deleteWorkout: (id: string) =>
    api.delete<{ message: string }>(`/workouts/${id}`),
};
