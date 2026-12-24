import { api } from '../api';

export type WellnessModule = 'nutrition' | 'water' | 'workout' | 'community';
export type BmrFormula = 'MIFFLIN_ST_JEOR' | 'HARRIS_BENEDICT' | 'ROZA_SHIZGAL';

export interface OnboardingMetrics {
  age: number | null;
  bmr: number | null;
  tdee: number | null;
  daily_kcal_target: number | null;
  daily_water_target: number | null;
  bmr_formula: BmrFormula;
  hydration_requires_professional_advice: boolean;
}

export interface OnboardingStatus {
  enabled_modules: WellnessModule[];
  missing_fields: Partial<Record<WellnessModule, string[]>>;
  metrics: OnboardingMetrics;
  disclaimer: string;
}

export interface ConsentStatus {
  current_version: string;
  accepted: boolean;
  history: { version: string; accepted_at: string }[];
}

export interface LegalDocuments {
  version: string;
  medical_disclaimer: string;
  terms: string;
  privacy: string;
}

export interface OnboardingContext {
  onboarding: OnboardingStatus;
  consent: ConsentStatus;
  legal: LegalDocuments | null;
}

export interface WaterLog {
  id?: string;
  log_date?: string;
  volume_ml: number;
  beverage_type?: WaterBeverageType;
  logged_at?: string;
  created_at?: string;
  effective_ml?: number;
}

export type WaterBeverageType =
  | 'WATER'
  | 'SOUP'
  | 'MILK'
  | 'TEA'
  | 'COFFEE'
  | 'ALCOHOL';

export interface CreateWaterLogResponse {
  entry: WaterLog & { effective_ml: number };
  coefficient_is_estimate: boolean;
}

export interface DailyWellnessStat {
  date: string;
  kcal_in: number;
  kcal_out: number;
  water_ml: number;
  water_target_ml: number | null;
  weight_kg: number | null;
  bmi: number | null;
  kcal_target?: number | null;
  has_log?: boolean;
}

export interface WellnessMeasurement {
  id?: string;
  recorded_at?: string;
  measured_date?: string;
  weight_kg?: number | string | null;
  height_cm?: number | string | null;
  bmi?: number | string | null;
  bmr?: number | string | null;
  tdee?: number | string | null;
  kcal_target?: number | string | null;
  water_target?: number | string | null;
}

export interface WellnessStats {
  from: string;
  to: string;
  days: DailyWellnessStat[];
  has_data?: boolean;
  water_streak?: { current_days: number; longest_days: number; today_done: boolean };
}

export const wellnessService = {
  getMenuTemplates: () => api.get<Record<string, unknown>[]>('/wellness/menu-templates'),
  getOnboarding: () => api.get<OnboardingStatus>('/wellness/onboarding'),
  getHome: (date?: string) =>
    api.get<Record<string, unknown>>(`/wellness/home${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  getMeasurements: (query?: { start_date?: string; end_date?: string }) => {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('from', query.start_date);
    if (query?.end_date) params.set('to', query.end_date);
    const suffix = params.toString();
    return api.get<WellnessMeasurement[]>(`/wellness/measurements${suffix ? `?${suffix}` : ''}`);
  },
  getStats: (query?: { start_date?: string; end_date?: string }) => {
    const params = new URLSearchParams();
    if (query?.start_date) params.set('from', query.start_date);
    if (query?.end_date) params.set('to', query.end_date);
    const suffix = params.toString();
    return api.get<WellnessStats>(`/wellness/stats${suffix ? `?${suffix}` : ''}`);
  },
  getWaterStreak: () => api.get<Record<string, unknown>>('/wellness/water/streak'),
  getWater: (date?: string) =>
    api.get<WaterLog[]>(`/wellness/water${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  logWater: (dto: { volume_ml: number; beverage_type?: WaterLog['beverage_type']; date?: string }) =>
    api.post<CreateWaterLogResponse>('/wellness/water', dto),
  deleteWater: (id: string) => api.delete<{ message: string }>(`/wellness/water/${encodeURIComponent(id)}`),
  getConsent: () => api.get<ConsentStatus>('/wellness/consent'),
  getLegal: () => api.get<LegalDocuments>('/legal', false),
  acceptConsent: (version: string) =>
    api.post<ConsentStatus>('/wellness/consent', { version, accepted: true }),
};
