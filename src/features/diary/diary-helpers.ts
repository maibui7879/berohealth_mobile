import type {
  DiaryMeal,
  FavoriteFoodItem,
  FoodCatalogItem,
  MealType,
  PlanAdherenceResponse,
} from '../../core/services/nutrition.service';
import type { SuggestMenuItem } from '../../core/services/ai.service';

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

export const WORKOUT_LABELS: Record<string, string> = {
  RUNNING: 'Chạy bộ',
  CYCLING: 'Đạp xe',
  WEIGHT_LIFTING: 'Tập tạ',
  WEIGHT_TRAINING: 'Tập tạ',
  YOGA: 'Yoga',
  SWIMMING: 'Bơi lội',
  CARDIO: 'Cardio',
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
