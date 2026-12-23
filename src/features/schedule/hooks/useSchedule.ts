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

export function defaultPlanDate(
  plan: Pick<NutritionPlan, 'date_from' | 'date_to'>,
  today: string,
) {
  if (today < plan.date_from) return plan.date_from;
  if (today > plan.date_to) return plan.date_to;
  return today;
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

function fulfilledValues<T>(results: PromiseSettledResult<T>[]) {
  return results.flatMap(result =>
    result.status === 'fulfilled' ? [result.value] : [],
  );
}

function failedSection(
  label: string,
  results: PromiseSettledResult<unknown>[],
) {
  const failures = results.filter(item => item.status === 'rejected');
  if (!failures.length) return [];
  return [label];
}

export function useSchedule(
  viewedPlan: NutritionPlan | null = null,
  requestedDate?: string,
) {
  const today = localDate();
  const [selectedDate, setSelectedDate] = useState(
    () => requestedDate ?? today,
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
          const today = localDate();
          setPlan(
            plans.find(
              item =>
                item.status === 'ACTIVE' &&
                !item.is_template &&
                item.date_from <= today &&
                item.date_to >= today,
            ) ??
              plans.find(
                item => item.status === 'ACTIVE' && !item.is_template,
              ) ??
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

  useEffect(() => {
    if (!activePlan || viewedPlan || requestedDate) return;
    setSelectedDate(current =>
      current === today ? defaultPlanDate(activePlan, today) : current,
    );
  }, [activePlan, requestedDate, today, viewedPlan]);

  const selectedDay = planDayFor(plan, selectedDate);
  const futureDay = selectedDate > localDate();
  const outsidePlan =
    !!plan && (selectedDate < plan.date_from || selectedDate > plan.date_to);

  useEffect(() => {
    // Future days only have a planned schedule, not actual progress yet.
    if (!plan || !selectedDay || futureDay) return;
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
      Promise.allSettled([
        nutritionService.getPlanAdherence(
          plan.id,
          selectedDate,
          controller.signal,
        ),
      ]),
      Promise.allSettled(
        (selectedDay.meals ?? []).map((_, index) =>
          nutritionService.getPlanMealState(
            plan.id,
            selectedDate,
            index,
            controller.signal,
          ),
        ),
      ),
      Promise.allSettled(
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
      .then(([adherenceResults, mealResults, workoutResults]) => {
        const failed = [
          ...failedSection('tổng kết ngày', adherenceResults),
          ...failedSection('trạng thái bữa ăn', mealResults),
          ...failedSection('trạng thái buổi tập', workoutResults),
        ];
        if (!controller.signal.aborted)
          setResult({
            ...base,
            loading: false,
            error: failed.length
              ? `Chưa xem được ${failed.join(
                  '; ',
                )}. Bạn vẫn có thể xem lịch ăn uống và tập luyện dự kiến. Vui lòng thử lại sau.`
              : null,
            adherence: fulfilledValues(adherenceResults)[0] ?? null,
            mealStates: fulfilledValues(mealResults),
            workoutStates: fulfilledValues(workoutResults),
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setResult({
            ...base,
            loading: false,
            error:
              'Chưa xem được kết quả đã ghi nhận của ngày này. Vui lòng thử lại sau.',
          });
      });
    return () => controller.abort();
  }, [plan, selectedDate, selectedDay, dayRevision, futureDay]);

  // Never expose the previous day's response while a new selection is rendering.
  const current =
    !futureDay &&
    result?.plan === plan &&
    result?.date === selectedDate &&
    selectedDay
      ? result
      : null;
  const dayError = current?.error ?? null;
  const retry = useCallback(() => {
    if (planError || !plan) reload();
    else setDayRevision(value => value + 1);
  }, [planError, plan, reload]);

  return {
    today,
    selectedDate,
    setSelectedDate,
    plan,
    activePlan,
    selectedDay,
    outsidePlan,
    futureDay,
    loading:
      loadingPlan ||
      (!futureDay && !!selectedDay && (!current || current.loading)),
    error: planError ?? dayError,
    loadingPlan,
    progressLoading:
      !futureDay && !!selectedDay && (!current || current.loading),
    planError,
    dayError,
    adherence: current?.adherence ?? null,
    mealStates: current?.mealStates ?? [],
    workoutStates: current?.workoutStates ?? [],
    reload,
    retry,
  };
}
