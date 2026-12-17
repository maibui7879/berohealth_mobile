import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../core/api/types';
import {
  nutritionService,
  type MealItem,
  type NutritionPlan,
  type NutritionPlanMeal,
  type PlanMealStateResponse,
} from '../../../core/services/nutrition.service';
import { localDate } from './useSchedule';
import { portionsOf, portionReady } from '../meal-display';

export function usePlanMeal({
  plan,
  date,
  meal,
  mealIndex,
  onChanged,
}: {
  plan: NutritionPlan;
  date: string;
  meal: NutritionPlanMeal;
  mealIndex: number;
  onChanged: () => void;
}) {
  const [state, setState] = useState<PlanMealStateResponse | null>(null);
  const [records, setRecords] = useState<MealItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const future = date > localDate();
  const canEdit = plan.status === 'ACTIVE' && !plan.is_template && !future;
  const closed = state?.status === 'FINISHED' || state?.status === 'SKIPPED';
  const ready = !!state && recordsLoaded && !loading;
  const reload = () => setRevision(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setRecordsLoaded(false);
    setError(null);
    Promise.allSettled([
      nutritionService.getPlanMealState(
        plan.id,
        date,
        mealIndex,
        controller.signal,
      ),
      future
        ? Promise.resolve([])
        : nutritionService.searchHistory(
            {
              startDate: date,
              endDate: date,
              mealType: meal.meal_type ?? undefined,
            },
            controller.signal,
          ),
    ]).then(([mealState, history]) => {
      if (controller.signal.aborted) return;
      setState(mealState.status === 'fulfilled' ? mealState.value : null);
      if (history.status === 'fulfilled') {
        setRecords(
          history.value
            .flatMap(entry => entry.items ?? [])
            .filter(
              item =>
                item.plan_id === plan.id &&
                item.plan_date === date &&
                item.plan_meal_index === mealIndex,
            ),
        );
        setRecordsLoaded(true);
      }
      if (mealState.status === 'rejected' || history.status === 'rejected')
        setError(
          'Chưa tải đủ trạng thái và khẩu phần đã ghi nhận. Bạn vẫn có thể xem lịch dự kiến, rồi thử tải lại.',
        );
      setLoading(false);
    });
    return () => controller.abort();
  }, [plan.id, date, mealIndex, meal.meal_type, future, revision]);

  const perform = async (request: () => Promise<unknown>) => {
    if (pending.current || !canEdit || !ready) return false;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      await request();
      reload();
      onChanged();
      return true;
    } catch (reason) {
      // A failed response may still have saved on the server; reload before retrying.
      setRecordsLoaded(false);
      if (reason instanceof ApiError && reason.statusCode === 409) {
        setError(
          reason.message.includes('MEAL_CLOSED')
            ? 'Bữa ăn đã đóng. Quay lại chi tiết bữa và mở lại trước khi ghi thêm.'
            : 'Khẩu phần đã được ghi nhận hoặc trạng thái bữa vừa thay đổi. Hãy tải lại để xem kết quả mới nhất.',
        );
      } else if (
        reason instanceof ApiError &&
        reason.message.includes('PLAN_')
      ) {
        setError(
          'Khẩu phần gốc chưa đủ khối lượng hoặc thông tin dinh dưỡng để ghi nhận.',
        );
      } else {
        setError(
          'Chưa lưu được thay đổi. Hãy tải lại để kiểm tra kết quả trước khi thử tiếp.',
        );
      }
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };
  const changeState = (action: 'finish' | 'skip' | 'reopen') =>
    perform(async () => {
      const key = { date, meal_index: mealIndex };
      const next =
        action === 'reopen'
          ? await nutritionService.reopenPlanMeal(plan.id, key)
          : await nutritionService.finishPlanMeal(plan.id, {
              ...key,
              skip: action === 'skip',
            });
      setState(next);
    });
  const checkIn = (itemIndex: number, weight: number) => {
    const item = portionsOf(meal)[itemIndex];
    if (
      closed ||
      !item ||
      !portionReady(item) ||
      !Number.isFinite(weight) ||
      weight < 0.01 ||
      weight > 10000 ||
      records.some(record => record.plan_item_index === itemIndex)
    )
      return Promise.resolve(false);
    return perform(async () => {
      const saved = await nutritionService.checkInPlanMeal(plan.id, {
        date,
        meal_index: mealIndex,
        item_index: itemIndex,
        weight_g: weight,
      });
      setRecords(previous => [...previous, ...(saved.meal.items ?? [])]);
    });
  };
  return {
    state,
    records,
    loading,
    busy,
    error,
    ready,
    future,
    canEdit,
    closed,
    reload,
    changeState,
    checkIn,
  };
}
