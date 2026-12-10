import { api } from '../api';

export interface DailyLog {
  id?: string;
  user_id?: string;
  log_date: string;
  water_consumed_ml: number;
  total_kcal_in: number;
  total_kcal_out: number;
  weight_log?: number;
  is_streak_day?: boolean;
}

export type CreateDailyLogInput = Omit<DailyLog, 'id' | 'user_id' | 'is_streak_day'>;

export const trackingService = {
  createDailyLog: (dto: CreateDailyLogInput) => api.post<DailyLog>('/tracking', dto),
  getDailyLog: (date: string) =>
    api.get<DailyLog>(`/tracking?date=${encodeURIComponent(date)}`),
  updateDailyLog: (id: string, dto: Partial<CreateDailyLogInput>) =>
    api.patch<DailyLog>(`/tracking/${id}`, dto),
  deleteDailyLog: (id: string) =>
    api.delete<{ message: string }>(`/tracking/${id}`),
};
