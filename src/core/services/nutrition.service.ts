import { api } from '../api';

export type MealType =
  | 'BREAKFAST'
  | 'LUNCH'
  | 'DINNER'
  | 'SNACK'
  | 'PRE_WORKOUT'
  | 'POST_WORKOUT';

export interface MealItemInput {
  food_name_vi: string;
  food_name_en?: string;
  estimated_kcal: number;
  is_allergen: boolean;
  warnings?: string[];
}

export interface CreateMealInput {
  date: string;
  meal_type: MealType;
  items: MealItemInput[];
}

export interface HistoryQuery {
  startDate?: string;
  endDate?: string;
  keyword?: string;
  mealType?: MealType;
}

export interface MacroTargets {
  daily_kcal_target?: number;
  target_protein_g?: number;
  target_carbs_g?: number;
  target_fat_g?: number;
}

export interface MealItem {
  id?: string;
  food_name_vi?: string;
  food_name_en?: string;
  estimated_kcal?: number;
  is_allergen?: boolean;
  warnings?: string[];
}

export interface DiaryMeal {
  id?: string;
  meal_type?: MealType;
  meal_kcal?: number;
  summary?: string;
  items?: MealItem[];
}

export type MealDiary = Partial<Record<MealType, DiaryMeal[]>>;

export interface DailyDashboard {
  total_kcal?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  diary?: MealDiary;
}

export interface WeeklyNutritionStat {
  date: string;
  total_kcal?: number;
}

export interface MealResponse extends DiaryMeal {
  id: string;
}

export const nutritionService = {
  createMeal: (dto: CreateMealInput) => api.post<MealResponse>('/nutrition/meals', dto),
  getDailyDashboard: (date?: string) =>
    api.get<DailyDashboard>(`/nutrition/daily${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  searchHistory: (query: HistoryQuery) => {
    const params = new URLSearchParams();
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.mealType) params.set('mealType', query.mealType);
    const queryString = params.toString();
    return api.get<DiaryMeal[]>(`/nutrition/history${queryString ? `?${queryString}` : ''}`);
  },
  deleteMeal: (id: string) => api.delete<{ message: string }>(`/nutrition/meals/${id}`),
  getWeeklyStats: () => api.get<WeeklyNutritionStat[]>('/nutrition/stats/weekly'),
  getMacroTargets: () => api.get<MacroTargets>('/nutrition/targets'),
};
