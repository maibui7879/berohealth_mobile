import type {
  MealItem,
  NutritionPlanMeal,
  PlanMealStateResponse,
} from '../../core/services/nutrition.service';

export type PlanPortion = Omit<MealItem, 'estimated_kcal'> &
  Pick<NutritionPlanMeal, 'suggestion' | 'kcal' | 'estimated_kcal'>;
export const mealStatusNames: Record<PlanMealStateResponse['status'], string> =
  {
    NOT_STARTED: 'Chưa bắt đầu',
    IN_PROGRESS: 'Đang ghi nhận',
    FINISHED: 'Đã kết thúc',
    SKIPPED: 'Đã bỏ bữa',
  };
export const mealStatusDescriptions: Record<
  PlanMealStateResponse['status'],
  string
> = {
  NOT_STARTED: 'Bữa này chưa có khẩu phần nào được ghi nhận.',
  IN_PROGRESS:
    'Bạn đã ghi nhận một phần của bữa. Có thể ghi thêm các khẩu phần còn lại hoặc kết thúc bữa.',
  FINISHED:
    'Bữa đã kết thúc. Các khẩu phần chưa ghi sẽ không được tính là đã ăn. Mở lại bữa nếu cần ghi thêm.',
  SKIPPED:
    'Bữa này được đánh dấu bỏ bữa và không có khẩu phần đã ghi nhận. Điều này có thể do bạn xác nhận hoặc ngày đã được chốt mà chưa có bản ghi.',
};
export const portionsOf = (meal: NutritionPlanMeal): PlanPortion[] =>
  Array.isArray(meal.items) ? meal.items : [meal];
export const portionName = (item: PlanPortion) =>
  item.food_name_vi || item.suggestion || 'Khẩu phần chưa có tên';
export const portionKcal = (item: PlanPortion) =>
  item.estimated_kcal ?? item.kcal;
export const validNutrient = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
export const mealAmount = (value: number | null | undefined, unit: string) =>
  validNutrient(value)
    ? `${value.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} ${unit}`
    : 'Chưa có dữ liệu';
export function portionReady(item: PlanPortion) {
  return (
    typeof item.weight_g === 'number' &&
    item.weight_g > 0 &&
    Number.isFinite(item.weight_g) &&
    [portionKcal(item), item.protein_g, item.carbs_g, item.fat_g].every(
      validNutrient,
    ) &&
    !!(item.food_name_vi ?? item.suggestion)?.trim()
  );
}
export function scalePortion(item: PlanPortion, weight: number) {
  const scaled = (value: number | null | undefined) =>
    validNutrient(value) &&
    typeof item.weight_g === 'number' &&
    item.weight_g > 0 &&
    Number.isFinite(weight) &&
    weight > 0
      ? Math.round(((value * weight) / item.weight_g) * 100) / 100
      : null;
  return {
    kcal: scaled(portionKcal(item)),
    protein_g: scaled(item.protein_g),
    carbs_g: scaled(item.carbs_g),
    fat_g: scaled(item.fat_g),
  };
}
