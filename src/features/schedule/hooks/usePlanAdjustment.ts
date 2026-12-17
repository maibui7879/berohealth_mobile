import { useState } from 'react';
import {
  nutritionService,
  type NutritionPlan,
  type NutritionPlanMeal,
  type PlanMealStateResponse,
  type ReplanPreviewResponse,
} from '../../../core/services/nutrition.service';

export function usePlanAdjustment({
  plan,
  date,
  today,
  meals,
  mealStates,
  onApplied,
}: {
  plan: NutritionPlan | null;
  date: string;
  today: string;
  meals: NutritionPlanMeal[];
  mealStates: PlanMealStateResponse[];
  onApplied: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [preview, setPreview] = useState<ReplanPreviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = () => {
    setPreview(null);
    setError(null);
    setVisible(true);
  };
  const close = () => {
    if (!loading) setVisible(false);
  };
  const submit = async () => {
    if (!plan || loading) return;
    const firstPending = meals.findIndex((_, index) => {
      if (date > today) return true;
      const state = mealStates.find(item => item.meal_index === index);
      return state && state.status !== 'FINISHED' && state.status !== 'SKIPPED';
    });
    if (date < today || firstPending < 0) {
      setError('Chỉ điều chỉnh từ hôm nay và cần còn bữa chưa kết thúc.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      if (preview) {
        await nutritionService.replanApply(plan.id, preview.preview_id);
        setVisible(false);
        setPreview(null);
        onApplied();
      } else {
        setPreview(
          await nutritionService.replanPreview(plan.id, {
            date,
            from_meal_index: firstPending,
            strategy: 'MILD_ADJUSTMENT',
            replan_workout: false,
          }),
        );
      }
    } catch {
      setError(
        preview
          ? 'Chưa lưu được điều chỉnh. Bạn thử lại sau nhé.'
          : 'Chưa tạo được bản xem trước. Bạn thử lại sau nhé.',
      );
    } finally {
      setLoading(false);
    }
  };
  return { visible, preview, loading, error, open, close, submit };
}
