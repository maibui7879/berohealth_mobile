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
  plan_id?: string | null;
  plan_date?: string | null;
  plan_meal_index?: number | null;
  plan_item_index?: number | null;
}

export interface DiaryMeal {
  id?: string;
  meal_id?: string;
  date?: string;
  meal_type?: MealType;
  meal_kcal?: number;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
  summary?: string;
  items?: MealItem[];
  is_safe?: boolean;
  logged_at?: string;
}

export type MealDiary = Partial<Record<MealType, DiaryMeal[]>>;

export interface DailyDashboard {
  id?: string;
  date?: string;
  total_kcal?: number;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  total_protein_g?: number | null;
  total_carbs_g?: number | null;
  total_fat_g?: number | null;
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

export type PlanStatus = 'ACTIVE' | 'COMPLETED' | 'ABANDONED';

export interface PlanMealStateSummary {
  planned_items: number;
  checked_in_items: number;
  not_eaten_items: number;
  pending_items: number;
}

export interface PlanMacroSummary {
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  macros_complete: boolean;
}

export interface PlanMealStateResponse {
  plan_id: string;
  date: string;
  meal_index: number;
  meal_type: MealType;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'FINISHED' | 'SKIPPED';
  finished_at: string | null;
  summary: PlanMealStateSummary;
  planned: { kcal: number | null } & PlanMacroSummary;
  actual: { kcal: number } & PlanMacroSummary;
  can_reopen: boolean;
}

export interface PlanWorkoutStateResponse {
  plan_id: string;
  date: string;
  workout_index: number;
  workout: NutritionPlanWorkout;
  status: 'PLANNED' | 'COMPLETED' | 'SKIPPED';
  workout_id: string | null;
  completed_at: string | null;
  skipped_at: string | null;
}

export interface PlanCheckInMealResponse {
  checked_in: true;
  nutrition_source: 'PLAN_PORTION_ESTIMATE';
  meal: MealResponse;
}

export interface PlanDailySummary {
  id: string;
  plan_id: string;
  date: string;
  status: 'FINALIZED';
  meal_summary: {
    planned: number;
    finished: number;
    skipped: number;
    in_progress: number;
    completion_percent: number;
  };
  workout_summary: {
    planned: number;
    completed: number;
    skipped: number;
    completion_percent: number;
  };
  nutrition_summary: {
    planned_kcal: number;
    actual_kcal: number;
    burned_kcal: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
  };
  finalized_at: string;
  notification_sent_at?: string | null;
}

export interface PlanAdherenceMacroSummary {
  total_protein_g: number | null;
  total_carbs_g: number | null;
  total_fat_g: number | null;
  macros_complete: boolean;
}

export interface PlanAdherenceResponse {
  date: string;
  plan_id: string;
  plan_day: NutritionPlanDay;
  planned: {
    kcal: number;
    meals: NutritionPlanMeal[];
    workout: NutritionPlanWorkout | null;
  } & PlanAdherenceMacroSummary;
  actual: {
    kcal: number;
    kcal_diff: number;
    meals: Array<
      {
        meal_type: MealType;
        kcal: number;
        check_ins: Array<{
          item_id: string;
          plan_id: string;
          date: string;
          meal_index: number;
          item_index: number;
          weight_g: number | null;
        }>;
        items: string[];
      } & PlanAdherenceMacroSummary
    >;
    workouts: Array<{
      activity_type: string;
      duration_minutes: number;
      burned_kcal: number;
    }>;
    workout_minutes: number;
    water_ml: number;
    water_target_ml: number;
    weight_kg: number | null;
  } & PlanAdherenceMacroSummary;
  scores: {
    kcal: number | null;
    workout: number | null;
    water: number | null;
    overall: number | null;
  };
  verdict: 'NO_DATA' | 'ON_TRACK' | 'SLIGHTLY_OFF' | 'OFF_TRACK';
}

export type ReplanStrategy = 'KEEP_DAILY_TARGET' | 'MILD_ADJUSTMENT' | 'EXTEND';

export interface ReplanPreviewInput {
  date: string;
  from_meal_index: number;
  strategy: ReplanStrategy;
  extend_days?: number;
  replan_workout?: boolean;
}

export interface ReplanChange {
  date: string;
  meal_index: number;
}

export interface ReplanWorkoutChange {
  date: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

export interface ReplanPreviewResponse {
  preview_id: string;
  expires_at: string;
  plan_id: string;
  applied: false;
  items: NutritionPlanDay[];
  date_to: string;
  goal_snapshot: Record<string, unknown>;
  summary: {
    strategy: ReplanStrategy;
    target_kcal: number;
    observed_excess_kcal: number;
    estimated_reduction_kcal: number;
    changed_meals: ReplanChange[];
    workout_replan_requested: boolean;
    workout_replanned: boolean;
    changed_workouts: ReplanWorkoutChange[];
    workout_burned_kcal: number;
    calorie_model: string;
  };
  warnings: string[];
}

export interface ReplanApplyResponse {
  applied: true;
  already_applied?: boolean;
  plan_id: string;
  preview_id: string;
  items?: NutritionPlanDay[];
  date_to?: string;
}

export interface PlanScheduleEntry {
  type: 'MEAL' | 'WORKOUT';
  key: string;
  title: string;
  start_time: string;
  end_time: string;
}

export interface NutritionPlanMeal {
  meal_type?: MealType | null;
  suggestion?: string | null;
  scheduled_time?: string;
  kcal?: number | null;
  estimated_kcal?: number | null;
  weight_g?: number | null;
  protein_g?: number | null;
  carbs_g?: number | null;
  fat_g?: number | null;
  items?: MealItem[];
}

export interface NutritionPlanWorkout {
  template_id?: string | null;
  template_code?: string | null;
  activity_type?: string | null;
  activity?: string | null;
  name?: string | null;
  duration_minutes?: number;
  burned_kcal?: number | null;
  note?: string;
  demo_video_url?: string | null;
  cover_emoji?: string | null;
  muscle_groups?: string[] | null;
  difficulty?: string | null;
  scheduled_time?: string;
  start_time?: string;
  end_time?: string;
  schedule_reason?: string;
}

export interface NutritionPlanDay {
  day: number;
  date?: string;
  meals?: NutritionPlanMeal[];
  workout?: NutritionPlanWorkout | NutritionPlanWorkout[] | null;
  schedule?: PlanScheduleEntry[];
  is_workday?: boolean;
  tip?: string;
}

export interface NutritionPlan {
  id: string;
  date_from: string;
  date_to: string;
  title?: string | null;
  status?: PlanStatus;
  goal_summary?: string | null;
  goal_snapshot?: Record<string, unknown> | null;
  is_template?: boolean;
  items?: NutritionPlanDay[];
}

export interface NutritionPlanQuery {
  status?: PlanStatus;
  is_template?: boolean;
}

export interface FoodCatalogItem {
  id: string;
  food_name_vi: string;
  food_name_en: string | null;
  display_name_vi?: string | null;
  display_name_en?: string | null;
  kcal_100g: number;
  protein_100g: number;
  carbs_100g: number;
  fat_100g: number;
  kcal_per_100g?: number;
  protein_per_100g?: number | null;
  carbs_per_100g?: number | null;
  fat_per_100g?: number | null;
  source?: string | null;
  image_url?: string | null;
  image_credit?: string | null;
}

export interface FavoriteFoodItem {
  id: string;
  user_id?: string;
  food_id?: string | null;
  food_name_vi?: string;
  food_name_en?: string | null;
  display_name_vi?: string | null;
  display_name_en?: string | null;
  kcal_100g?: number | null;
  protein_100g?: number | null;
  carbs_100g?: number | null;
  fat_100g?: number | null;
  kcal_per_100g?: number | null;
  protein_per_100g?: number | null;
  carbs_per_100g?: number | null;
  fat_per_100g?: number | null;
  note?: string | null;
  source?: string | null;
  image_url?: string | null;
  food?: FoodCatalogItem | null;
  created_at?: string;
}

export interface CreateFavoriteInput {
  food_id?: string;
  food_name_vi?: string;
  food_name_en?: string;
  kcal_100g?: number;
  protein_100g?: number;
  carbs_100g?: number;
  fat_100g?: number;
  note?: string;
}

export interface FoodSearchQuery {
  q: string;
  limit?: number;
  signal?: AbortSignal;
}

export interface SemanticFoodSearchQuery {
  q: string;
  max_kcal?: number;
  limit?: number;
  signal?: AbortSignal;
}

export interface FoodSubmissionInput {
  food_name_vi: string;
  food_name_en?: string;
  kcal_100g?: number;
  protein_100g?: number;
  carbs_100g?: number;
  fat_100g?: number;
  image_url?: string;
  note?: string;
}

export interface FoodSubmission extends FoodSubmissionInput {
  id: string;
  user_id: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewer_id?: string | null;
  created_at: string;
  reviewed_at?: string | null;
}

export const nutritionService = {
  searchFoods: (query: FoodSearchQuery) => {
    const params = new URLSearchParams();
    if (query.q !== undefined) params.set('q', query.q);
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    return api.get<FoodCatalogItem[]>(
      `/foods/search?${params.toString()}`,
      true,
      query.signal,
    );
  },
  semanticSearchFoods: (query: SemanticFoodSearchQuery) => {
    const params = new URLSearchParams({ q: query.q });
    if (query.max_kcal !== undefined)
      params.set('max_kcal', String(query.max_kcal));
    if (query.limit !== undefined) params.set('limit', String(query.limit));
    return api.get<FoodCatalogItem[]>(
      `/foods/semantic-search?${params.toString()}`,
      true,
      query.signal,
    );
  },
  getFood: (id: string) =>
    api.get<FoodCatalogItem>(`/foods/${encodeURIComponent(id)}`),
  listFavorites: (signal?: AbortSignal) =>
    api.get<FavoriteFoodItem[]>('/favorites', true, signal),
  createFavorite: (dto: CreateFavoriteInput) =>
    api.post<FavoriteFoodItem>('/favorites', dto),
  deleteFavorite: (id: string) =>
    api.delete<{ message: string }>(`/favorites/${encodeURIComponent(id)}`),
  submitFoodForReview: (dto: FoodSubmissionInput) =>
    api.post<{ message: string; submission: FoodSubmission }>(
      '/foods/submissions',
      dto,
    ),
  listMyFoodSubmissions: () =>
    api.get<FoodSubmission[]>('/foods/submissions/mine'),
  createMeal: (dto: CreateMealInput) =>
    api.post<MealResponse>('/nutrition/meals', dto),
  updateMeal: (id: string, dto: UpdateMealInput) =>
    api.patch<MealResponse>(`/nutrition/meals/${encodeURIComponent(id)}`, dto),
  getDailyDashboard: (date?: string, signal?: AbortSignal) =>
    api.get<DailyDashboard>(
      `/nutrition/daily${date ? `?date=${encodeURIComponent(date)}` : ''}`,
      true,
      signal,
    ),
  searchHistory: (query: HistoryQuery, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (query.startDate) params.set('startDate', query.startDate);
    if (query.endDate) params.set('endDate', query.endDate);
    if (query.keyword) params.set('keyword', query.keyword);
    if (query.mealType) params.set('mealType', query.mealType);
    const queryString = params.toString();
    return api.get<DiaryMeal[]>(
      `/nutrition/history${queryString ? `?${queryString}` : ''}`,
      true,
      signal,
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
  getMacroTargets: (signal?: AbortSignal) =>
    api.get<MacroTargets>('/nutrition/targets', true, signal),
  createPlan: (dto: NutritionPlanInput) =>
    api.post<{ message: string; plan: NutritionPlan }>('/nutrition/plans', dto),
  listPlans: (query?: NutritionPlanQuery, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (query?.status) params.set('status', query.status);
    if (query?.is_template !== undefined)
      params.set('is_template', String(query.is_template));
    const suffix = params.toString();
    return api.get<NutritionPlan[]>(
      `/nutrition/plans${suffix ? `?${suffix}` : ''}`,
      true,
      signal,
    );
  },
  getPlan: (id: string) =>
    api.get<NutritionPlan>(`/nutrition/plans/${encodeURIComponent(id)}`),
  updatePlan: (id: string, dto: { title?: string; status: PlanStatus }) =>
    api.patch<{ message: string; plan: NutritionPlan }>(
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
    return api.get<{ items: NutritionPlan[]; total: number }>(
      `/nutrition/plans/templates${suffix ? `?${suffix}` : ''}`,
    );
  },
  clonePlanTemplate: (id: string, dto: { start_date: string }) =>
    api.post<{ message: string; plan: NutritionPlan }>(
      `/nutrition/plans/templates/${encodeURIComponent(id)}/clone`,
      dto,
    ),
  publishPlanTemplate: (
    id: string,
    dto: { title?: string; cover_emoji?: string } = {},
  ) =>
    api.post<{ message: string; plan: NutritionPlan }>(
      `/nutrition/plans/${encodeURIComponent(id)}/publish`,
      dto,
    ),
  getActiveAdherence: (date: string, signal?: AbortSignal) =>
    api.get<PlanAdherenceResponse>(
      `/nutrition/plans/active/adherence?date=${encodeURIComponent(date)}`,
      true,
      signal,
    ),
  getPlanAdherence: (id: string, date: string, signal?: AbortSignal) =>
    api.get<PlanAdherenceResponse>(
      `/nutrition/plans/${encodeURIComponent(
        id,
      )}/adherence?date=${encodeURIComponent(date)}`,
      true,
      signal,
    ),
  finishPlanMeal: (
    id: string,
    dto: { date: string; meal_index: number; skip?: boolean },
  ) =>
    api.post<PlanMealStateResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/meals/finish`,
      dto,
    ),
  reopenPlanMeal: (id: string, dto: { date: string; meal_index: number }) =>
    api.post<PlanMealStateResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/meals/reopen`,
      dto,
    ),
  getPlanMealState: (
    id: string,
    date: string,
    mealIndex: number,
    signal?: AbortSignal,
  ) =>
    api.get<PlanMealStateResponse>(
      `/nutrition/plans/${encodeURIComponent(
        id,
      )}/meals/state?date=${encodeURIComponent(date)}&meal_index=${mealIndex}`,
      true,
      signal,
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
    api.post<PlanCheckInMealResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/check-ins`,
      dto,
    ),
  checkInPlanWorkout: (
    id: string,
    dto: {
      date: string;
      workout_index: number;
      duration_minutes?: number;
      burned_kcal?: number;
    },
  ) =>
    api.post<PlanWorkoutStateResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/workouts/check-in`,
      dto,
    ),
  reopenPlanWorkout: (
    id: string,
    dto: { date: string; workout_index: number },
  ) =>
    api.post<PlanWorkoutStateResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/workouts/reopen`,
      dto,
    ),
  getPlanWorkoutState: (
    id: string,
    date: string,
    workoutIndex: number,
    signal?: AbortSignal,
  ) =>
    api.get<PlanWorkoutStateResponse>(
      `/nutrition/plans/${encodeURIComponent(
        id,
      )}/workouts/state?date=${encodeURIComponent(
        date,
      )}&workout_index=${workoutIndex}`,
      true,
      signal,
    ),
  getPlanDailySummary: (id: string, date: string) =>
    api.get<PlanDailySummary | null>(
      `/nutrition/plans/${encodeURIComponent(
        id,
      )}/daily-summary?date=${encodeURIComponent(date)}`,
    ),
  replanPreview: (id: string, dto: ReplanPreviewInput) =>
    api.post<ReplanPreviewResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/replan-preview`,
      dto,
    ),
  replanApply: (id: string, preview_id: string) =>
    api.post<ReplanApplyResponse>(
      `/nutrition/plans/${encodeURIComponent(id)}/replan-apply`,
      { preview_id: preview_id },
    ),
};
