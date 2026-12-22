import { useCallback, useEffect, useState } from 'react';
import {
  nutritionService,
  type NutritionPlan,
  type NutritionPlanDay,
  type PlanAdherenceResponse,
  type PlanMealStateResponse,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';

export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

export function planWorkouts(day?: NutritionPlanDay) {
  return day?.workout
    ? Array.isArray(day.workout)
      ? day.workout
      : [day.workout]
    : [];
}

export function planDayFor(plan: NutritionPlan | null, date: string) {
  if (!plan || date < plan.date_from || date > plan.date_to) return undefined;
  // UTC date-only arithmetic avoids 23/25-hour day errors around daylight saving.
  const index = Math.round(
    (Date.parse(date) - Date.parse(plan.date_from)) / 86400000,
  );
  return plan.items?.find(day => day.day === index + 1) ?? plan.items?.[index];
}

interface DayResult {
  plan: NutritionPlan;
  date: string;
  loading: boolean;
  error: string | null;
  adherence: PlanAdherenceResponse | null;
  mealStates: PlanMealStateResponse[];
  workoutStates: PlanWorkoutStateResponse[];
}

export function useSchedule(
  viewedPlan: NutritionPlan | null = null,
  initialDate?: string,
) {
  const [selectedDate, setSelectedDate] = useState(
    () => initialDate ?? localDate(),
  );
  const [activePlan, setPlan] = useState<NutritionPlan | null>(null);
  const plan = viewedPlan ?? activePlan;
  const [loadingPlan, setLoadingPlan] = useState(true);
  const [planError, setPlanError] = useState<string | null>(null);
  const [planRevision, setPlanRevision] = useState(0);
  const [dayRevision, setDayRevision] = useState(0);
  const [result, setResult] = useState<DayResult | null>(null);

  const reload = useCallback(() => setPlanRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingPlan(true);
    setPlanError(null);
    nutritionService
      .listPlans({ status: 'ACTIVE', is_template: false }, controller.signal)
      .then(plans => {
        if (!controller.signal.aborted) {
          setPlan(
            plans.find(item => item.status === 'ACTIVE' && !item.is_template) ??
              null,
          );
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setPlanError('Không thể tải kế hoạch. Vui lòng thử lại.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingPlan(false);
      });
    return () => controller.abort();
  }, [planRevision]);

  const selectedDay = planDayFor(plan, selectedDate);
  const outsidePlan =
    !!plan && (selectedDate < plan.date_from || selectedDate > plan.date_to);

  useEffect(() => {
    if (!plan || !selectedDay) return;
    const controller = new AbortController();
    const base: DayResult = {
      plan,
      date: selectedDate,
      loading: true,
      error: null,
      adherence: null,
      mealStates: [],
      workoutStates: [],
    };
    setResult(base);
    Promise.all([
      nutritionService.getPlanAdherence(
        plan.id,
        selectedDate,
        controller.signal,
      ),
      Promise.all(
        (selectedDay.meals ?? []).map((_, index) =>
          nutritionService.getPlanMealState(
            plan.id,
            selectedDate,
            index,
            controller.signal,
          ),
        ),
      ),
      Promise.all(
        planWorkouts(selectedDay).map((_, index) =>
          nutritionService.getPlanWorkoutState(
            plan.id,
            selectedDate,
            index,
            controller.signal,
          ),
        ),
      ),
    ])
      .then(([adherence, mealStates, workoutStates]) => {
        if (!controller.signal.aborted)
          setResult({
            ...base,
            loading: false,
            adherence,
            mealStates,
            workoutStates,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({
            ...base,
            loading: false,
            error: 'Không thể tải tiến độ của ngày này. Vui lòng thử lại.',
          });
      });
    return () => controller.abort();
  }, [plan, selectedDate, selectedDay, dayRevision]);

  // Never expose the previous day's response while a new selection is rendering.
  const current =
    result?.plan === plan && result?.date === selectedDate && selectedDay
      ? result
      : null;
  const dayError = current?.error ?? null;
  const retry = useCallback(() => {
    if (planError || !plan) reload();
    else setDayRevision(value => value + 1);
  }, [planError, plan, reload]);

  return {
    today: localDate(),
    selectedDate,
    setSelectedDate,
    plan,
    activePlan,
    selectedDay,
    outsidePlan,
    loading: loadingPlan || (!!selectedDay && (!current || current.loading)),
    error: planError ?? dayError,
    adherence: current?.adherence ?? null,
    mealStates: current?.mealStates ?? [],
    workoutStates: current?.workoutStates ?? [],
    reload,
    retry,
  };
}
