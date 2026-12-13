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
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  amount_unit?: string;
  serving_count?: number | null;
  serving_size?: number | null;
  package_size?: number | null;
  package_unit?: string | null;
  kcal_scope?: string | null;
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
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  amount_unit?: string | null;
  serving_count?: number | null;
  serving_size?: number | null;
  package_size?: number | null;
  package_unit?: string | null;
  kcal_scope?: string | null;
}

export interface DiaryMeal {
  id?: string;
  meal_type?: MealType;
  meal_kcal?: number;
  summary?: string;
  items?: MealItem[];
  is_safe?: boolean;
  logged_at?: string;
}

export type MealDiary = Partial<Record<MealType, DiaryMeal[]>>;

export interface DailyDashboard {
  total_kcal?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  diary?: MealDiary;
  warnings?: string[];
}

export interface WeeklyNutritionStat {
  id?: string;
  date: string;
  total_kcal?: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
}

export interface MealResponse extends DiaryMeal {
  id: string;
}

export interface UpdateMealInput extends Partial<CreateMealInput> {}

export interface SuggestFoodQuery {
  date?: string;
  meal_type?: MealType;
  limit?: number;
}

export interface NutritionPlanInput {
  date_from: string;
  date_to?: string;
  title?: string;
  goal_summary?: string;
  goal_snapshot?: Record<string, unknown>;
  items: unknown[];
}

export interface PlanScheduleEntry {
  type: 'MEAL' | 'WORKOUT';
  key: string;
  title: string;
  start_time: string;
  end_time: string;
}

export interface NutritionPlanDay {
  day: number;
  date?: string;
  meals?: Array<
    Record<string, unknown> & { meal_type?: MealType; scheduled_time?: string }
  >;
  workout?: Record<string, unknown> & {
    scheduled_time?: string;
    start_time?: string;
    end_time?: string;
  };
  schedule?: PlanScheduleEntry[];
  is_workday?: boolean;
}

export interface NutritionPlan {
  id: string;
  date_from: string;
  date_to: string;
  title?: string | null;
  status?: string;
  items?: NutritionPlanDay[];
  [key: string]: unknown;
}

export interface FoodCatalogItem {
  id: string;
  food_name_vi: string;
  food_name_en: string | null;
  display_name_vi?: string | null;
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  source?: string | null;
  image_url?: string | null;
  image_credit?: string | null;
}

export interface FoodSearchQuery {
  q: string;
  limit?: number;
  signal?: AbortSignal;
}

export const nutritionService = {
  searchFoods: (query: FoodSearchQuery) => {
    const params = new URLSearchParams({ q: query.q });
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    return api.get<FoodCatalogItem[]>(
      `/foods/search?${params.toString()}`,
      true,
      query.signal,
    );
  },
  getFood: (id: string) =>
    api.get<FoodCatalogItem>(`/foods/${encodeURIComponent(id)}`),
  createMeal: (dto: CreateMealInput) =>
    api.post<MealResponse>('/nutrition/meals', dto),
  updateMeal: (id: string, dto: UpdateMealInput) =>
    api.patch<MealResponse>(`/nutrition/meals/${encodeURIComponent(id)}`, dto),
  getDailyDashboard: (date?: string) =>
    api.get<DailyDashboard>(
      `/nutrition/daily${date ? `?date=${encodeURIComponent(date)}` : ''}`,
    ),
  searchHistory: (query: HistoryQuery) => {
    const params = new URLSearchParams();
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.mealType) params.set('mealType', query.mealType);
    const queryString = params.toString();
    return api.get<DiaryMeal[]>(
      `/nutrition/history${queryString ? `?${queryString}` : ''}`,
    );
  },
  suggest: (query: SuggestFoodQuery = {}) => {
    const params = new URLSearchParams();
    if (query.date) params.set('date', query.date);
    if (query.meal_type) params.set('meal_type', query.meal_type);
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    const suffix = params.toString();
    return api.get<Record<string, unknown>[]>(
      `/nutrition/suggest${suffix ? `?${suffix}` : ''}`,
    );
  },
  discover: (query: SuggestFoodQuery = {}) => {
    const params = new URLSearchParams();
    if (query.date) params.set('date', query.date);
    if (query.meal_type) params.set('meal_type', query.meal_type);
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    const suffix = params.toString();
    return api.get<Record<string, unknown>[]>(
      `/nutrition/discover${suffix ? `?${suffix}` : ''}`,
    );
  },
  deleteMeal: (id: string) =>
    api.delete<{ message: string }>(`/nutrition/meals/${id}`),
  getWeeklyStats: () =>
    api.get<WeeklyNutritionStat[]>('/nutrition/stats/weekly'),
  getMacroTargets: () => api.get<MacroTargets>('/nutrition/targets'),
  createPlan: (dto: NutritionPlanInput) =>
    api.post<{ message: string; plan: NutritionPlan }>('/nutrition/plans', dto),
  listPlans: (query?: { status?: string; is_template?: boolean }) => {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.is_template !== undefined)
      params.set('is_template', String(query.is_template));
    const suffix = params.toString();
    return api.get<NutritionPlan[]>(
      `/nutrition/plans${suffix ? `?${suffix}` : ''}`,
    );
  },
  getPlan: (id: string) =>
    api.get<NutritionPlan>(`/nutrition/plans/${encodeURIComponent(id)}`),
  updatePlan: (id: string, dto: Record<string, unknown>) =>
    api.patch<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}`,
      dto,
    ),
  getPlanTemplates: (query?: {
    sort?: 'hot' | 'new';
    limit?: number;
    offset?: number;
  }) => {
    const params = new URLSearchParams();
    if (query?.sort) params.set('sort', query.sort);
    if (query?.limit !== undefined) params.set('limit', String(query.limit));
    if (query?.offset !== undefined) params.set('offset', String(query.offset));
    const suffix = params.toString();
    return api.get<Record<string, unknown>[]>(
      `/nutrition/plans/templates${suffix ? `?${suffix}` : ''}`,
    );
  },
  clonePlanTemplate: (id: string, dto: { start_date: string }) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/templates/${encodeURIComponent(id)}/clone`,
      dto,
    ),
  publishPlanTemplate: (
    id: string,
    dto: { title?: string; cover_emoji?: string } = {},
  ) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/publish`,
      dto,
    ),
  getActiveAdherence: (date?: string) =>
    api.get<Record<string, unknown>>(
      `/nutrition/plans/active/adherence${
        date ? `?date=${encodeURIComponent(date)}` : ''
      }`,
    ),
  getPlanAdherence: (id: string, date?: string) =>
    api.get<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/adherence${
        date ? `?date=${encodeURIComponent(date)}` : ''
      }`,
    ),
  finishPlanMeal: (
    id: string,
    dto: { date: string; meal_index: number; skip?: boolean },
  ) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/meals/finish`,
      dto,
    ),
  reopenPlanMeal: (id: string, dto: { date: string; meal_index: number }) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/meals/reopen`,
      dto,
    ),
  getPlanMealState: (id: string, date: string, mealIndex: number) =>
    api.get<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(
        id,
      )}/meals/state?date=${encodeURIComponent(date)}&meal_index=${mealIndex}`,
    ),
  checkInPlanMeal: (
    id: string,
    dto: {
      date: string;
      meal_index: number;
      item_index?: number;
      weight_g: number;
    },
  ) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/check-ins`,
      dto,
    ),
  replanPreview: (id: string, dto: Record<string, unknown>) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/replan-preview`,
      dto,
    ),
  replanApply: (id: string, preview_id: string) =>
    api.post<Record<string, unknown>>(
      `/nutrition/plans/${encodeURIComponent(id)}/replan-apply`,
      { preview_id: preview_id },
    ),
};
