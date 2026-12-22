import type {
  DiaryMeal,
  FavoriteFoodItem,
  FoodCatalogItem,
  MealType,
  PlanAdherenceResponse,
  PlanWorkoutStateResponse,
} from '../../core/services/nutrition.service';
import type { SuggestMenuItem } from '../../core/services/ai.service';
import type {
  ActivityType,
  ExerciseTemplate,
  Workout,
} from '../../core/services/workout.service';

export const STITCH_COLORS = {
  primary: '#226B4D',
  onPrimary: '#FFFFFF',
  primaryPressed: '#18573D',
  primaryTint: '#EEF6F0',
  onPrimaryTint: '#226B4D',
  text: '#24312B',
  mutedText: '#667085',
  surface: '#FFFFFF',
  background: '#F8FAF8',
  border: '#E3E7E3',
  track: '#DCE5F5',
  danger: '#B42318',
  onDanger: '#FFFFFF',
  dangerTint: '#FDECEC',
  onDangerTint: '#B42318',
} as const;

export const MEAL_ORDER: MealType[] = [
  'BREAKFAST',
  'LUNCH',
  'DINNER',
  'SNACK',
  'PRE_WORKOUT',
  'POST_WORKOUT',
];

export const MEAL_SHORT_LABELS: Record<MealType, string> = {
  BREAKFAST: 'Sáng',
  LUNCH: 'Trưa',
  DINNER: 'Tối',
  SNACK: 'Phụ',
  PRE_WORKOUT: 'Trước tập',
  POST_WORKOUT: 'Sau tập',
};

export const MEAL_FULL_LABELS: Record<MealType, string> = {
  BREAKFAST: 'Bữa sáng',
  LUNCH: 'Bữa trưa',
  DINNER: 'Bữa tối',
  SNACK: 'Bữa phụ',
  PRE_WORKOUT: 'Trước tập',
  POST_WORKOUT: 'Sau tập',
};

export const WORKOUT_ACTIVITY_ORDER: ActivityType[] = [
  'RUNNING',
  'CYCLING',
  'WEIGHT_LIFTING',
  'YOGA',
  'SWIMMING',
  'CARDIO',
];

export const WORKOUT_LABELS: Record<string, string> = {
  RUNNING: 'Chạy bộ',
  CYCLING: 'Đạp xe',
  WEIGHT_LIFTING: 'Tập tạ',
  WEIGHT_TRAINING: 'Tập tạ',
  YOGA: 'Yoga',
  SWIMMING: 'Bơi',
  CARDIO: 'Cardio',
};

const DIFFICULTY_LABELS: Record<string, string> = {
  EASY: 'Cơ bản',
  BEGINNER: 'Cơ bản',
  LIGHT: 'Nhẹ nhàng',
  MEDIUM: 'Trung bình',
  MODERATE: 'Trung bình',
  INTERMEDIATE: 'Trung bình',
  HARD: 'Nâng cao',
  ADVANCED: 'Nâng cao',
};

const MUSCLE_GROUP_LABELS: Record<string, string> = {
  LEGS: 'Chân',
  LEG: 'Chân',
  THIGHS: 'Đùi',
  QUADS: 'Đùi',
  HAMSTRINGS: 'Đùi sau',
  GLUTES: 'Mông',
  CALVES: 'Bắp chân',
  CARDIO: 'Tim mạch',
  HEART: 'Tim mạch',
  CHEST: 'Ngực',
  SHOULDERS: 'Vai',
  SHOULDER: 'Vai',
  BACK: 'Lưng',
  ARMS: 'Tay',
  BICEPS: 'Tay trước',
  TRICEPS: 'Tay sau',
  CORE: 'Cơ lõi',
  ABS: 'Bụng',
  FULL_BODY: 'Toàn thân',
  FULLBODY: 'Toàn thân',
  UPPER_BODY: 'Thân trên',
  LOWER_BODY: 'Thân dưới',
  FLEXIBILITY: 'Giãn cơ',
  MOBILITY: 'Linh hoạt',
};

export function todayIso(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(now.getDate()).padStart(2, '0')}`;
}

export function shiftIsoDate(iso: string, offsetDays: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + offsetDays);
  return todayIso(date);
}

export function formatDateFullVN(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export function formatDateShortVN(iso: string): string {
  const [, m, d] = iso.split('-').map(Number);
  if (!m || !d) return iso;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`;
}

export function formatDiaryHeaderDate(iso: string, today = todayIso()): string {
  const full = formatDateFullVN(iso);
  if (iso === today) return `Hôm nay · ${full}`;
  if (iso === shiftIsoDate(today, -1)) return `Hôm qua · ${full}`;
  if (iso === shiftIsoDate(today, 1)) return `Ngày mai · ${full}`;
  return full;
}

export function defaultMealTypeForNow(now = new Date()): MealType {
  const hour = now.getHours();
  if (hour < 10) return 'BREAKFAST';
  if (hour < 14) return 'LUNCH';
  if (hour < 17) return 'SNACK';
  return 'DINNER';
}

export function formatNumberVN(value: number): string {
  return Math.round(value).toLocaleString('vi-VN');
}

export function formatMacroValue(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}g` : `${rounded.toFixed(1)}g`;
}

export function getMealId(meal: DiaryMeal): string {
  return meal.id ?? meal.meal_id ?? '';
}

export function getMealTitle(meal: DiaryMeal): string {
  const names = meal.items
    ?.map(item => item.food_name_vi?.trim())
    .filter((value): value is string => Boolean(value));
  if (names && names.length > 0) return names.join(', ');
  if (meal.summary?.trim()) return meal.summary.trim();
  return MEAL_FULL_LABELS[meal.meal_type ?? 'LUNCH'] ?? 'Bữa ăn';
}

export function getMealWeightDisplay(meal: DiaryMeal): string {
  const weights = (meal.items ?? [])
    .map(item => item.weight_g)
    .filter((w): w is number => typeof w === 'number' && Number.isFinite(w) && w > 0);
  if (weights.length === 0) return 'Gram: —';
  const total = Math.round(weights.reduce((sum, w) => sum + w, 0));
  return `${total}g`;
}

export interface NormalizedFoodOption {
  id?: string;
  favoriteId?: string | null;
  nameVi: string;
  nameEn?: string | null;
  kcalPer100g: number;
  proteinPer100g: number | null;
  carbsPer100g: number | null;
  fatPer100g: number | null;
  sourceLabel: string;
  isOfficialSource: boolean;
  defaultWeightG: number;
  /** True when item originated from AI suggestion with portion-level estimates */
  isAiEstimate?: boolean;
  iconHint: 'drumstick' | 'wheat' | 'soup' | 'utensils';
}

function inferFoodIcon(name: string): NormalizedFoodOption['iconHint'] {
  const lower = name.toLowerCase();
  if (
    lower.includes('gà') ||
    lower.includes('thịt') ||
    lower.includes('bò') ||
    lower.includes('heo') ||
    lower.includes('cá') ||
    lower.includes('tôm') ||
    lower.includes('trứng')
  ) {
    return 'drumstick';
  }
  if (
    lower.includes('cơm') ||
    lower.includes('gạo') ||
    lower.includes('bánh mì') ||
    lower.includes('yến mạch') ||
    lower.includes('khoai') ||
    lower.includes('bún') ||
    lower.includes('mì')
  ) {
    return 'wheat';
  }
  if (
    lower.includes('canh') ||
    lower.includes('phở') ||
    lower.includes('súp') ||
    lower.includes('cháo') ||
    lower.includes('lẩu')
  ) {
    return 'soup';
  }
  return 'utensils';
}

export function resolveSourceMeta(source?: string | null): {
  shortLabel: string;
  fullLabel: string;
  isOfficial: boolean;
} {
  const raw = (source ?? '').trim().toLowerCase();
  if (
    !raw ||
    raw.includes('vdd') ||
    raw.includes('viện') ||
    raw.includes('nin') ||
    raw.includes('usda') ||
    raw.includes('official') ||
    raw.includes('system') ||
    raw.includes('catalog')
  ) {
    return {
      shortLabel: 'Viện DD',
      fullLabel: 'Viện Dinh Dưỡng',
      isOfficial: true,
    };
  }
  if (raw.includes('community') || raw.includes('user') || raw.includes('submission')) {
    return {
      shortLabel: 'Cộng đồng',
      fullLabel: 'Cộng đồng',
      isOfficial: false,
    };
  }
  return {
    shortLabel: source?.trim() || 'Viện DD',
    fullLabel: source?.trim() || 'Viện Dinh Dưỡng',
    isOfficial: true,
  };
}

export function normalizeCatalogFood(item: FoodCatalogItem): NormalizedFoodOption {
  const nameVi = item.display_name_vi?.trim() || item.food_name_vi?.trim() || 'Món ăn';
  const nameEn = item.display_name_en ?? item.food_name_en ?? null;
  const kcal = Number(item.kcal_100g ?? item.kcal_per_100g ?? 0);
  const protein = item.protein_100g ?? item.protein_per_100g ?? null;
  const carbs = item.carbs_100g ?? item.carbs_per_100g ?? null;
  const fat = item.fat_100g ?? item.fat_per_100g ?? null;
  const src = resolveSourceMeta(item.source);

  return {
    id: item.id,
    nameVi,
    nameEn,
    kcalPer100g: Number.isFinite(kcal) ? kcal : 0,
    proteinPer100g: protein !== null && Number.isFinite(Number(protein)) ? Number(protein) : null,
    carbsPer100g: carbs !== null && Number.isFinite(Number(carbs)) ? Number(carbs) : null,
    fatPer100g: fat !== null && Number.isFinite(Number(fat)) ? Number(fat) : null,
    sourceLabel: src.fullLabel,
    isOfficialSource: src.isOfficial,
    defaultWeightG: 150,
    iconHint: inferFoodIcon(nameVi),
  };
}

export function normalizeFavoriteFood(item: FavoriteFoodItem): NormalizedFoodOption {
  const base = item.food;
  const nameVi =
    item.display_name_vi?.trim() ||
    item.food_name_vi?.trim() ||
    base?.display_name_vi?.trim() ||
    base?.food_name_vi?.trim() ||
    'Món yêu thích';
  const nameEn =
    item.display_name_en ??
    item.food_name_en ??
    base?.display_name_en ??
    base?.food_name_en ??
    null;
  const kcal = Number(
    item.kcal_100g ??
      item.kcal_per_100g ??
      base?.kcal_100g ??
      base?.kcal_per_100g ??
      0,
  );
  const protein =
    item.protein_100g ??
    item.protein_per_100g ??
    base?.protein_100g ??
    base?.protein_per_100g ??
    null;
  const carbs =
    item.carbs_100g ??
    item.carbs_per_100g ??
    base?.carbs_100g ??
    base?.carbs_per_100g ??
    null;
  const fat =
    item.fat_100g ??
    item.fat_per_100g ??
    base?.fat_100g ??
    base?.fat_per_100g ??
    null;

  return {
    id: item.food_id ?? undefined,
    favoriteId: item.id,
    nameVi,
    nameEn,
    kcalPer100g: Number.isFinite(kcal) ? kcal : 0,
    proteinPer100g: protein !== null && Number.isFinite(Number(protein)) ? Number(protein) : null,
    carbsPer100g: carbs !== null && Number.isFinite(Number(carbs)) ? Number(carbs) : null,
    fatPer100g: fat !== null && Number.isFinite(Number(fat)) ? Number(fat) : null,
    sourceLabel: 'Yêu thích',
    isOfficialSource: Boolean(item.food_id),
    defaultWeightG: 150,
    iconHint: inferFoodIcon(nameVi),
  };
}

export function normalizeAiSuggestedItem(item: SuggestMenuItem): NormalizedFoodOption {
  const refWeight =
    typeof item.weight_g === 'number' && Number.isFinite(item.weight_g) && item.weight_g > 0
      ? item.weight_g
      : 200;
  const factor = 100 / refWeight;
  return {
    nameVi: item.food_name_vi,
    nameEn: item.food_name_en ?? null,
    kcalPer100g: Math.round(item.estimated_kcal * factor * 10) / 10,
    proteinPer100g:
      item.protein_g !== null && item.protein_g !== undefined
        ? Math.round(item.protein_g * factor * 10) / 10
        : null,
    carbsPer100g:
      item.carbs_g !== null && item.carbs_g !== undefined
        ? Math.round(item.carbs_g * factor * 10) / 10
        : null,
    fatPer100g:
      item.fat_g !== null && item.fat_g !== undefined
        ? Math.round(item.fat_g * factor * 10) / 10
        : null,
    sourceLabel: 'Ước tính AI',
    isOfficialSource: true,
    defaultWeightG: Math.round(refWeight),
    isAiEstimate: true,
    iconHint: inferFoodIcon(item.food_name_vi),
  };
}

export interface PlanCheckInLink {
  planId: string;
  date: string;
  mealIndex: number;
  itemIndex: number;
}

export function findPlanLinkForMeal(
  meal: DiaryMeal,
  adherence: PlanAdherenceResponse | null,
): PlanCheckInLink | null {
  if (!adherence?.actual?.meals?.length) return null;
  const itemIds = new Set(
    (meal.items ?? []).map(item => item.id).filter((id): id is string => Boolean(id)),
  );
  if (itemIds.size === 0) return null;

  for (const actualMeal of adherence.actual.meals) {
    for (const checkIn of actualMeal.check_ins ?? []) {
      if (itemIds.has(checkIn.item_id)) {
        return {
          planId: checkIn.plan_id || adherence.plan_id,
          date: checkIn.date || adherence.date,
          mealIndex: checkIn.meal_index,
          itemIndex: checkIn.item_index,
        };
      }
    }
  }
  return null;
}

export function extractUserAllergies(
  allergies?: { allergen_name: string }[] | string[] | null,
): string[] {
  if (!allergies || !Array.isArray(allergies)) return [];
  return allergies
    .map(item => (typeof item === 'string' ? item : item?.allergen_name))
    .filter((value): value is string => Boolean(value && value.trim()));
}

export function formatActivityLabel(activityType?: string | null): string {
  if (!activityType) return 'Tập luyện';
  const normalized = activityType.trim().toUpperCase();
  return WORKOUT_LABELS[normalized] ?? WORKOUT_LABELS[activityType] ?? activityType;
}

export function formatDifficultyLabel(difficulty?: string | null): string {
  if (!difficulty || !difficulty.trim()) return '—';
  const key = difficulty.trim().toUpperCase();
  return DIFFICULTY_LABELS[key] ?? difficulty.trim();
}

export function formatMuscleGroups(groups?: string[] | null): string {
  if (!groups || !Array.isArray(groups) || groups.length === 0) return '—';
  const labels = groups
    .map(raw => {
      const cleaned = raw.trim();
      if (!cleaned) return '';
      const key = cleaned.toUpperCase().replace(/[\s-]+/g, '_');
      return MUSCLE_GROUP_LABELS[key] ?? cleaned;
    })
    .filter(Boolean);
  return labels.length > 0 ? labels.join(' & ') : '—';
}

export interface NormalizedExerciseTemplate {
  id: string;
  code: string;
  activityType: ActivityType;
  activityLabel: string;
  nameVi: string;
  nameEn: string | null;
  muscleGroups: string[];
  muscleGroupsLabel: string;
  difficultyLabel: string;
  defaultDurationMinutes: number | null;
  demoVideoUrl: string | null;
  demoVideoDuration: string | null;
  coverEmoji: string | null;
}

export function normalizeExerciseTemplate(
  raw: ExerciseTemplate,
): NormalizedExerciseTemplate {
  const activityType: ActivityType =
    raw.activity_type === 'WEIGHT_TRAINING'
      ? 'WEIGHT_LIFTING'
      : raw.activity_type || 'CARDIO';
  const muscleGroups = Array.isArray(raw.muscle_groups)
    ? raw.muscle_groups.filter(
        (item): item is string => typeof item === 'string' && Boolean(item.trim()),
      )
    : [];
  const duration =
    typeof raw.default_duration_minutes === 'number' &&
    Number.isFinite(raw.default_duration_minutes) &&
    raw.default_duration_minutes > 0
      ? Math.round(raw.default_duration_minutes)
      : null;

  return {
    id: raw.id,
    code: raw.code,
    activityType,
    activityLabel: formatActivityLabel(activityType),
    nameVi: raw.name_vi?.trim() || raw.name_en?.trim() || formatActivityLabel(activityType),
    nameEn: raw.name_en ?? null,
    muscleGroups,
    muscleGroupsLabel: formatMuscleGroups(muscleGroups),
    difficultyLabel: formatDifficultyLabel(raw.difficulty),
    defaultDurationMinutes: duration,
    demoVideoUrl: raw.demo_video_url?.trim() || null,
    demoVideoDuration: raw.demo_video_duration?.trim() || null,
    coverEmoji: raw.cover_emoji?.trim() || null,
  };
}

export interface PlanWorkoutLink {
  planId: string;
  date: string;
  workoutIndex: number;
  planActivityTitle?: string | null;
}

export function findPlanLinkForWorkout(
  workout: Workout,
  workoutStates: PlanWorkoutStateResponse[],
): PlanWorkoutLink | null {
  if (!workout.id || !workoutStates.length) return null;
  const matched = workoutStates.find(
    state => state.workout_id && state.workout_id === workout.id,
  );
  if (!matched) return null;
  return {
    planId: matched.plan_id,
    date: matched.date,
    workoutIndex: matched.workout_index,
    planActivityTitle: matched.workout?.activity ?? null,
  };
}

export function getWorkoutDisplayTitle(
  workout: Workout,
  planLink?: PlanWorkoutLink | null,
): string {
  const fromPlan = planLink?.planActivityTitle?.trim();
  if (fromPlan) return fromPlan;
  const fromTemplate = workout.template?.name_vi?.trim();
  if (fromTemplate) return fromTemplate;
  const fromWorkout = workout.name?.trim() || workout.activity?.trim();
  if (fromWorkout) return fromWorkout;
  return formatActivityLabel(workout.activity_type);
}

export type NumericParseError = 'empty' | 'invalid' | 'decimal' | 'range';

export type NumericParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: NumericParseError };

export function parseStrictInteger(
  raw: string,
  options: { min?: number; max?: number } = {},
): NumericParseResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  const normalized = trimmed.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, reason: 'invalid' };
  }
  if (normalized.includes('.')) {
    return { ok: false, reason: 'decimal' };
  }
  const num = Number(normalized);
  if (!Number.isSafeInteger(num)) {
    return { ok: false, reason: 'invalid' };
  }
  if (
    (options.min !== undefined && num < options.min) ||
    (options.max !== undefined && num > options.max)
  ) {
    return { ok: false, reason: 'range' };
  }
  return { ok: true, value: num };
}

export function parseStrictNumber(
  raw: string,
  options: { min?: number; max?: number; allowZero?: boolean } = {},
): NumericParseResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'empty' };
  const normalized = trimmed.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return { ok: false, reason: 'invalid' };
  }
  const num = Number(normalized);
  if (!Number.isFinite(num)) {
    return { ok: false, reason: 'invalid' };
  }
  const min = options.min;
  const max = options.max;
  if (
    (options.allowZero === false && num <= 0) ||
    (min !== undefined && num < min) ||
    (max !== undefined && num > max)
  ) {
    return { ok: false, reason: 'range' };
  }
  return { ok: true, value: num };
}

function translateSingleValidationRule(message: string): string | null {
  const text = message.trim();
  const lower = text.toLowerCase();

  if (lower.includes('burned_kcal')) {
    if (
      lower.includes('positive') ||
      lower.includes('less than 1') ||
      lower.includes('not be empty') ||
      lower.includes('number') ||
      lower.includes('integer')
    ) {
      return 'Calo tiêu hao ước tính phải là số nguyên dương (tối thiểu 1 kcal, không nhập số thập phân).';
    }
    return 'Giá trị calo tiêu hao ước tính không hợp lệ.';
  }

  if (lower.includes('duration_minutes')) {
    if (
      lower.includes('positive') ||
      lower.includes('less than 1') ||
      lower.includes('integer') ||
      lower.includes('number')
    ) {
      return 'Thời lượng tập phải là số nguyên dương (tối thiểu 1 phút, không nhập số thập phân).';
    }
    return 'Thời lượng tập không hợp lệ.';
  }

  if (lower.includes('activity_type')) {
    return 'Loại hoạt động tập luyện không hợp lệ. Vui lòng chọn lại.';
  }

  if (lower.includes('template_id')) {
    return 'Bài tập mẫu không hợp lệ hoặc không còn tồn tại.';
  }

  if (lower.includes('estimated_kcal')) {
    return 'Số calo món ăn phải là số không âm hợp lệ.';
  }

  if (lower.includes('weight_g')) {
    if (lower.includes('greater than') || lower.includes('10000')) {
      return 'Khối lượng món ăn tối đa 10.000 gram.';
    }
    return 'Khối lượng món ăn (gram) phải là số hợp lệ lớn hơn 0.';
  }

  if (lower.includes('protein_g')) {
    return 'Lượng đạm (g) phải là số không âm hợp lệ.';
  }

  if (lower.includes('carbs_g')) {
    return 'Lượng tinh bột (g) phải là số không âm hợp lệ.';
  }

  if (lower.includes('fat_g')) {
    return 'Lượng chất béo (g) phải là số không âm hợp lệ.';
  }

  if (lower.includes('food_name_vi')) {
    return 'Tên món ăn không hợp lệ hoặc bị bỏ trống.';
  }

  if (lower.includes('meal_type')) {
    return 'Loại bữa ăn không hợp lệ. Vui lòng chọn lại.';
  }

  if (lower.includes('date')) {
    if (lower.includes('future')) {
      return 'Không thể ghi nhận cho ngày tương lai.';
    }
    return 'Ngày ghi nhận không đúng định dạng hợp lệ.';
  }

  if (lower.includes('items')) {
    return 'Bữa ăn phải có ít nhất một món hợp lệ.';
  }

  return null;
}

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

export function translateDiaryError(reason: unknown, fallback: string): string {
  const statusCode =
    reason &&
    typeof reason === 'object' &&
    'statusCode' in reason &&
    typeof (reason as { statusCode?: unknown }).statusCode === 'number'
      ? (reason as { statusCode: number }).statusCode
      : undefined;

  const rawMessage =
    reason instanceof Error
      ? reason.message.trim()
      : typeof reason === 'string'
      ? reason.trim()
      : reason &&
        typeof reason === 'object' &&
        'message' in reason &&
        typeof (reason as { message?: unknown }).message === 'string'
      ? (reason as { message: string }).message.trim()
      : '';

  if (rawMessage) {
    // Handle comma-separated NestJS validation errors (e.g. "burned_kcal must be...,items.0.weight_g must...")
    const parts = rawMessage.split(/,\s*(?=[a-z0-9_.]+\s)/i);
    const translatedParts: string[] = [];
    for (const part of parts) {
      const translated = translateSingleValidationRule(part);
      if (translated && !translatedParts.includes(translated)) {
        translatedParts.push(translated);
      }
    }
    if (translatedParts.length > 0) {
      return translatedParts.join(' ');
    }

    const lower = rawMessage.toLowerCase();
    if (
      lower.includes('network request failed') ||
      lower.includes('failed to fetch') ||
      lower.includes('network error')
    ) {
      return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.';
    }
    if (lower.includes('timeout') || lower.includes('timed out')) {
      return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
    }
    if (lower.includes('unauthorized')) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    }
    if (lower.includes('forbidden')) {
      return 'Bạn không có quyền thực hiện thao tác này.';
    }
    if (lower.includes('not found')) {
      return 'Không tìm thấy dữ liệu yêu cầu.';
    }
    if (lower.includes('conflict') || lower.includes('already exists')) {
      return 'Dữ liệu này đã tồn tại hoặc đã được ghi nhận trước đó.';
    }
    if (lower.includes('too many requests') || lower.includes('rate limit')) {
      return 'Bạn thao tác quá nhanh hoặc AI đang quá tải. Vui lòng thử lại sau ít phút.';
    }
    if (lower.includes('internal server error')) {
      return 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.';
    }
    if (lower.includes('bad request') || lower.includes('validation failed')) {
      return 'Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại.';
    }

    // Preserve natural Vietnamese server messages without leaking raw English/field errors
    if (
      VIETNAMESE_CHAR_REGEX.test(rawMessage) &&
      !/[a-z]+_[a-z]+/i.test(rawMessage) &&
      !/^yêu cầu thất bại \(\d+\)$/i.test(rawMessage)
    ) {
      return rawMessage;
    }
  }

  if (statusCode === 0) {
    return 'Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.';
  }
  if (statusCode === 408) {
    return 'Máy chủ phản hồi quá lâu. Vui lòng thử lại.';
  }
  if (statusCode === 401) {
    return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
  }
  if (statusCode === 403) {
    return 'Bạn không có quyền thực hiện thao tác này.';
  }
  if (statusCode === 404) {
    return 'Không tìm thấy dữ liệu yêu cầu.';
  }
  if (statusCode === 409) {
    return 'Dữ liệu này đã tồn tại hoặc đã được ghi nhận trước đó.';
  }
  if (statusCode === 429) {
    return 'Bạn thao tác quá nhanh hoặc AI đang quá tải. Vui lòng thử lại sau ít phút.';
  }
  if (statusCode !== undefined && statusCode >= 500) {
    return 'Hệ thống đang gặp sự cố tạm thời. Vui lòng thử lại sau.';
  }
  if (statusCode === 400) {
    return 'Dữ liệu nhập chưa hợp lệ. Vui lòng kiểm tra lại.';
  }

  return fallback;
}
