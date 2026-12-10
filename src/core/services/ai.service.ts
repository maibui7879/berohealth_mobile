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
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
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
  date?: string;
  meal_type: MealType | null;
  total_kcal: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
  macros_complete?: boolean;
  items: SuggestMenuItem[];
  meals?: SuggestMenuGroup[];
}

export interface SuggestMenuItem {
  meal_type?: MealType;
  food_name_vi: string;
  food_name_en?: string;
  estimated_kcal: number;
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  reason?: string;
}

export interface SuggestMenuGroup {
  meal_type: MealType;
  total_kcal: number;
  items: SuggestMenuItem[];
}

export interface SuggestPlanResult {
  start_date?: string;
  end_date?: string;
  duration_days: number;
  goal_summary: string;
  estimated_weeks?: number;
  days: SuggestPlanDay[];
}

export interface SuggestPlanDay {
  day: number;
  date?: string;
  total_kcal?: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
  meals: Array<{
    meal_type: MealType;
    suggestion: string;
    kcal: number;
    weight_g?: number | null;
    protein_g?: number | null;
    carbs_g?: number | null;
    fat_g?: number | null;
  }>;
  workout?: { activity?: string; duration_minutes?: number; note?: string };
  tip?: string;
}

export interface SuggestPlanInput {
  start_date?: string;
  period?: 'WEEK' | 'MONTH';
  duration_days?: number;
}

export interface ReviewDayInput {
  date: string;
  plan_id?: string;
}

export interface AiChatInput {
  message: string;
  conversation_id?: string;
}

export interface AiChatResponse {
  conversation_id: string;
  message?: string;
  reply?: string;
  [key: string]: unknown;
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
  suggestPlanWith: (input: SuggestPlanInput = {}) =>
    api.post<SuggestPlanResult>('/ai/suggest-plan', input),
  reviewDay: (input: ReviewDayInput) =>
    api.post<Record<string, unknown>>('/ai/review-day', input),
  chat: (input: AiChatInput) =>
    api.post<AiChatResponse>('/ai/chat', input),
  retryChat: (conversationId: string) =>
    api.post<AiChatResponse>('/ai/chat/retry', { conversation_id: conversationId }),
  listConversations: () => api.get<Record<string, unknown>[]>('/ai/conversations'),
  getConversation: (id: string, limit = 50) =>
    api.get<Record<string, unknown>>(
      `/ai/conversations/${encodeURIComponent(id)}?limit=${limit}`,
    ),
  deleteConversation: (id: string) =>
    api.delete<{ message: string }>(`/ai/conversations/${encodeURIComponent(id)}`),
};
