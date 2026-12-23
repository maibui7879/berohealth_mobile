import { useCallback, useEffect, useRef, useState } from 'react';
import {
  nutritionService,
  type NutritionPlan,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import { localDate } from './useSchedule';

export function usePlanWorkout({
  plan,
  date,
  workoutIndex,
  onChanged,
}: {
  plan: NutritionPlan;
  date: string;
  workoutIndex: number;
  onChanged: () => void;
}) {
  const [state, setState] = useState<PlanWorkoutStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  const pending = useRef(false);
  const future = date > localDate();
  const canEdit = plan.status === 'ACTIVE' && !plan.is_template && !future;
  const reload = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    nutritionService
      .getPlanWorkoutState(plan.id, date, workoutIndex, controller.signal)
      .then(result => {
        if (!controller.signal.aborted) setState(result);
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setError('Chưa tải được trạng thái buổi tập. Hãy thử tải lại.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [date, plan.id, revision, workoutIndex]);

  const perform = async (request: () => Promise<PlanWorkoutStateResponse>) => {
    if (pending.current || !canEdit || loading) return false;
    pending.current = true;
    setBusy(true);
    setError(null);
    try {
      setState(await request());
      onChanged();
      return true;
    } catch {
      setError(
        'Chưa lưu được trạng thái buổi tập. Hãy tải lại trước khi thử tiếp.',
      );
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const complete = () =>
    perform(() =>
      nutritionService.checkInPlanWorkout(plan.id, {
        date,
        workout_index: workoutIndex,
      }),
    );
  const reopen = () =>
    perform(() =>
      nutritionService.reopenPlanWorkout(plan.id, {
        date,
        workout_index: workoutIndex,
      }),
    );

  return {
    state,
    loading,
    busy,
    error,
    future,
    canEdit,
    complete,
    reopen,
    reload,
  };
}
