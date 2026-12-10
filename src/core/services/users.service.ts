import { api } from '../api';
import type { BmrFormula, WellnessModule } from './wellness.service';
import type { MessageResponse } from './types';

export interface UserProfile {
  full_name?: string;
  avatar_url?: string;
  date_of_birth?: string;
  gender?: string;
  height_cm?: number;
  current_weight_kg?: number;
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
  locale?: 'vi' | 'en' | null;
}

export interface CurrentUser {
  id?: string;
  email?: string;
  profile?: UserProfile | null;
  setting?: UserSettings | null;
  allergies?: { allergen_name: string }[] | string[];
}

export interface UploadFile {
  uri: string;
  name: string;
  type: string;
}

export const usersService = {
  getMe: () => api.get<CurrentUser>('/users/me'),
  getSettings: () => api.get<UserSettings>('/users/settings'),
  updateProfile: (dto: Partial<UserProfile>) =>
    api.put<CurrentUser>('/users/profile', dto),
  updateAllergies: (allergies: string[]) =>
    api.put<CurrentUser>('/users/allergies', { allergies }),
  updateSettings: (dto: Partial<UserSettings>) =>
    api.put<UserSettings>('/users/settings', dto),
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
