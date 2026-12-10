import { api, apiRequest } from '../api';
import type { MealType } from './nutrition.service';

export interface AnalyzeFoodInput {
  imageUri: string;
  imageMimeType?: string;
  imageName?: string;
  weight_g?: number;
  additional_info?: string;
}

export interface AnalyzeFoodResult {
  food_name_vi: string;
  food_name_en: string;
  estimated_kcal: number;
  is_safe_for_user: boolean;
  warnings: string[];
  ingredients: { name: string; is_allergen: boolean }[];
}

export interface SuggestMenuInput {
  date?: string;
  meal_type?: MealType;
  kcal_target?: number;
  note?: string;
}

export interface SuggestMenuResult {
  meal_type: MealType;
  total_kcal: number;
  items: { food_name_vi: string; food_name_en?: string; estimated_kcal: number; reason?: string }[];
}

export interface SuggestPlanResult {
  duration_days: number;
  goal_summary: string;
  estimated_weeks?: number;
  days: unknown[];
}

export const aiService = {
  analyzeFood(input: AnalyzeFoodInput) {
    const form = new FormData();
    const extension = input.imageMimeType?.split('/')[1] ?? 'jpg';
    form.append('file', {
      uri: input.imageUri,
      name: input.imageName ?? `meal.${extension}`,
      type: input.imageMimeType ?? 'image/jpeg',
    } as unknown as Blob);
    if (input.weight_g !== undefined) form.append('weight_g', String(input.weight_g));
    if (input.additional_info) form.append('additional_info', input.additional_info);
    return apiRequest<AnalyzeFoodResult>('/ai/analyze-food', {
      method: 'POST',
      body: form,
    });
  },
  suggestMenu: (input: SuggestMenuInput = {}) =>
    api.post<SuggestMenuResult>('/ai/suggest-menu', input),
  suggestPlan: (duration_days = 7) =>
    api.post<SuggestPlanResult>('/ai/suggest-plan', { duration_days }),
};
