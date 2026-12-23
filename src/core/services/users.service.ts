import { api } from '../api';
import type { BmrFormula, WellnessModule } from './wellness.service';
import type { MessageResponse } from './types';

export type FoodPreferenceKind = 'LIKE' | 'DISLIKE';

export interface UserFoodPreference {
  id: string;
  user_id?: string;
  food_id: string | null;
  food_name_vi: string;
  food_name_en: string | null;
  preference: FoodPreferenceKind;
  kcal_100g?: number;
  protein_100g?: number;
  carbs_100g?: number;
  fat_100g?: number;
  note?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface FoodPreferenceInput {
  food_id?: string;
  food_name_vi?: string;
  preference: FoodPreferenceKind;
}

export interface UserProfile {
  full_name?: string;
  avatar_url?: string;
  date_of_birth?: string;
  gender?: string;
  height_cm?: number;
  current_weight_kg?: number;
  bmi?: number | null;
  bmr?: number | null;
  tdee?: number | null;
  goal_type?: 'LOSE_WEIGHT' | 'MAINTAIN' | 'GAIN_MUSCLE';
  diet_type?: 'STANDARD' | 'VEGAN' | 'VEGETARIAN' | 'KETO' | 'PALEO' | 'HALAL';
  daily_kcal_target?: number;
  daily_water_target?: number;
  activity_level?: 'SEDENTARY' | 'LIGHT' | 'MODERATE' | 'ACTIVE';
  enabled_modules?: WellnessModule[];
  bmr_formula?: BmrFormula;
  hydration_restricted?: boolean;
  blood_type?: string | null;
  occupation?: string | null;
  activity_habits?: string | null;
  medical_conditions?: string[];
}

export interface UserSettings {
  show_water?: boolean;
  show_calories?: boolean;
  show_workout?: boolean;
  water_start_time?: string;
  water_end_time?: string;
  remind_water?: boolean;
  water_interval_mins?: number;
  remind_meals?: boolean;
  meal_times?: Record<string, string>;
  schedule_preferences?: SchedulePreferences | null;
  locale?: 'vi' | 'en' | null;
}

export type WorkoutTimePreference = 'AUTO' | 'BEFORE_WORK' | 'LUNCH' | 'AFTER_WORK' | 'EVENING';

export interface SchedulePreferences {
  wake_time?: string;
  sleep_time?: string;
  work_start_time?: string | null;
  work_end_time?: string | null;
  work_days?: number[];
  workout_preference?: WorkoutTimePreference;
}

export interface CurrentUser {
  id?: string;
  email?: string;
  role?: 'USER' | 'ADMIN';
  profile?: UserProfile | null;
  setting?: UserSettings | null;
  allergies?: { allergen_name: string }[] | string[];
  food_preferences?: UserFoodPreference[];
}

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export const usersService = {
  getMe: () => api.get<CurrentUser>('/users/me'),
  getSettings: () => api.get<UserSettings>('/users/settings'),
  getSchedulePreferences: async () => {
    const settings = await api.get<UserSettings>('/users/settings');
    return settings.schedule_preferences ?? null;
  },
  updateProfile: (dto: Partial<UserProfile>) =>
    api.put<CurrentUser>('/users/profile', dto),
  updateAllergies: (allergies: string[]) =>
    api.put<CurrentUser>('/users/allergies', { allergies }),
  getFoodPreferences: () =>
    api.get<UserFoodPreference[]>('/users/food-preferences'),
  updateFoodPreferences: (food_preferences: FoodPreferenceInput[]) =>
    api.put<UserFoodPreference[]>('/users/food-preferences', {
      food_preferences,
    }),
  updateSettings: (dto: Partial<UserSettings>) =>
    api.put<UserSettings>('/users/settings', dto),
  updateSchedulePreferences: (schedule_preferences: SchedulePreferences) =>
    api.put<UserSettings>('/users/settings', { schedule_preferences }),
  updateLocale: (locale: 'vi' | 'en') =>
    api.put<UserSettings>('/users/settings/locale', { locale }),
  uploadAvatar: (file: UploadFile) => {
    const form = new FormData();
    form.append('file', file as unknown as Blob);
    return api.post<CurrentUser>('/users/avatar', form);
  },
  updateDeviceToken: (device_token: string) =>
    api.put<MessageResponse>('/users/device-token', { device_token }),
  deleteAccount: () => api.delete<MessageResponse>('/users/me'),
};
