import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../core/auth';
import {
  nutritionService,
  type DailyDashboard,
  type DiaryMeal,
  type MacroTargets,
  type MealType,
  type NutritionPlanDay,
  type PlanAdherenceResponse,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import {
  workoutService,
  type Workout,
} from '../../../core/services/workout.service';
import {
  MEAL_ORDER,
  getMealId,
  todayIso,
  translateDiaryError,
} from '../diary-helpers';

export interface DiaryMacroTotals {
  protein: number;
  carbs: number;
  fat: number;
  hasAnyMacro: boolean;
}

interface DaySnapshot {
  date: string;
  loading: boolean;
  error: string | null;
  dashboard: DailyDashboard | null;
  historyMeals: DiaryMeal[];
  workouts: Workout[];
  adherence: PlanAdherenceResponse | null;
  workoutStates: PlanWorkoutStateResponse[];
}

function plannedWorkoutCount(day?: NutritionPlanDay): number {
  if (!day?.workout) return 0;
  return Array.isArray(day.workout) ? day.workout.length : 1;
}

export function useDiaryDay(initialDate?: string) {
  const { user } = useAuth();
  const [date, setDate] = useState(() => initialDate ?? todayIso());
  const [targets, setTargets] = useState<MacroTargets | null>(null);
  const [targetsRevision, setTargetsRevision] = useState(0);
  const [dayRevision, setDayRevision] = useState(0);
  const [snapshot, setSnapshot] = useState<DaySnapshot | null>(null);

  const reload = useCallback(() => {
    setDayRevision(value => value + 1);
    setTargetsRevision(value => value + 1);
  }, []);

  const retry = useCallback(() => {
    setDayRevision(value => value + 1);
  }, []);

  // Load user macro targets once per mount or explicit reload (independent of date).
  useEffect(() => {
    const controller = new AbortController();
    nutritionService
      .getMacroTargets(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) {
          setTargets(data);
        }
      })
      .catch(() => {
        // Fallback smoothly to user.profile.daily_kcal_target when /targets is unavailable.
      });
    return () => controller.abort();
  }, [targetsRevision]);

  // Load daily meals, workouts, and active plan adherence with abort + stale-date protection.
  useEffect(() => {
    const controller = new AbortController();
    const base: DaySnapshot = {
      date,
      loading: true,
      error: null,
      dashboard: null,
      historyMeals: [],
      workouts: [],
      adherence: null,
      workoutStates: [],
    };
    setSnapshot(base);

    Promise.all([
      nutritionService.getDailyDashboard(date, controller.signal),
      nutritionService
        .searchHistory({ startDate: date, endDate: date }, controller.signal)
        .catch(() => [] as DiaryMeal[]),
      workoutService
        .getWorkouts(date, controller.signal)
        .catch(() => [] as Workout[]),
      nutritionService
        .getActiveAdherence(date, controller.signal)
        .catch(() => null),
    ])
      .then(async ([daily, history, sessions, activeAdherence]) => {
        if (controller.signal.aborted) return;

        let workoutStates: PlanWorkoutStateResponse[] = [];
        const planId = activeAdherence?.plan_id;
        const count = plannedWorkoutCount(activeAdherence?.plan_day);
        if (planId && count > 0) {
          const settled = await Promise.all(
            Array.from({ length: count }, (_, idx) =>
              nutritionService
                .getPlanWorkoutState(planId, date, idx, controller.signal)
                .catch(() => null),
            ),
          );
          if (controller.signal.aborted) return;
          workoutStates = settled.filter(
            (item): item is PlanWorkoutStateResponse => item !== null,
          );
        }

        setSnapshot({
          date,
          loading: false,
          error: null,
          dashboard: daily,
          historyMeals: Array.isArray(history) ? history : [],
          workouts: Array.isArray(sessions) ? sessions : [],
          adherence: activeAdherence,
          workoutStates,
        });
      })
      .catch(reason => {
        if (controller.signal.aborted) return;
        setSnapshot({
          date,
          loading: false,
          error: translateDiaryError(
            reason,
            'Không tải được dữ liệu nhật ký. Vui lòng thử lại.',
          ),
          dashboard: null,
          historyMeals: [],
          workouts: [],
          adherence: null,
          workoutStates: [],
        });
      });

    return () => controller.abort();
  }, [date, dayRevision]);

  // Never expose the previous day's response while a new selection is rendering.
  const current = snapshot?.date === date ? snapshot : null;
  const dashboard = current?.dashboard ?? null;
  const historyMeals = useMemo(
    () => current?.historyMeals ?? [],
    [current?.historyMeals],
  );
  const workouts = useMemo(
    () => current?.workouts ?? [],
    [current?.workouts],
  );
  const adherence = current?.adherence ?? null;
  const workoutStates = useMemo(
    () => current?.workoutStates ?? [],
    [current?.workoutStates],
  );
  const loading = !current || current.loading;
  const error = current?.error ?? null;

  const mealsByType = useMemo<Record<MealType, DiaryMeal[]>>(() => {
    const grouped: Record<MealType, DiaryMeal[]> = {
      BREAKFAST: [],
      LUNCH: [],
      DINNER: [],
      SNACK: [],
      PRE_WORKOUT: [],
      POST_WORKOUT: [],
    };
    const seen = new Set<string>();

    const diary = dashboard?.diary;
    if (diary) {
      for (const mealType of MEAL_ORDER) {
        const list = diary[mealType] ?? [];
        for (const meal of list) {
          const id = getMealId(meal);
          if (id) seen.add(id);
          grouped[mealType].push({
            ...meal,
            meal_type: meal.meal_type ?? mealType,
          });
        }
      }
    }

    for (const meal of historyMeals) {
      const id = getMealId(meal);
      if (id && seen.has(id)) {
        const type =
          meal.meal_type && MEAL_ORDER.includes(meal.meal_type)
            ? meal.meal_type
            : 'SNACK';
        const existingIndex = grouped[type].findIndex(
          existing => getMealId(existing) === id,
        );
        if (
          existingIndex >= 0 &&
          (!grouped[type][existingIndex].items ||
            grouped[type][existingIndex].items!.length === 0) &&
          meal.items?.length
        ) {
          grouped[type][existingIndex] = {
            ...grouped[type][existingIndex],
            items: meal.items,
            summary: grouped[type][existingIndex].summary ?? meal.summary,
          };
        }
        continue;
      }
      const type =
        meal.meal_type && MEAL_ORDER.includes(meal.meal_type)
          ? meal.meal_type
          : 'SNACK';
      if (id) seen.add(id);
      grouped[type].push({ ...meal, meal_type: type });
    }

    return grouped;
  }, [dashboard?.diary, historyMeals]);

  const allMeals = useMemo(
    () => MEAL_ORDER.flatMap(type => mealsByType[type]),
    [mealsByType],
  );

  const totalKcal = useMemo(() => {
    if (
      typeof dashboard?.total_kcal === 'number' &&
      Number.isFinite(dashboard.total_kcal)
    ) {
      return Math.round(dashboard.total_kcal);
    }
    return Math.round(
      allMeals.reduce((sum, meal) => sum + Number(meal.meal_kcal ?? 0), 0),
    );
  }, [allMeals, dashboard?.total_kcal]);

  const dailyKcalTarget = useMemo(() => {
    const raw =
      targets?.daily_kcal_target ?? user?.profile?.daily_kcal_target ?? null;
    return typeof raw === 'number' && Number.isFinite(raw) && raw > 0
      ? Math.round(raw)
      : null;
  }, [targets?.daily_kcal_target, user?.profile?.daily_kcal_target]);

  const macros = useMemo<DiaryMacroTotals>(() => {
    const dashP = dashboard?.total_protein_g ?? dashboard?.protein_g;
    const dashC = dashboard?.total_carbs_g ?? dashboard?.carbs_g;
    const dashF = dashboard?.total_fat_g ?? dashboard?.fat_g;
    if (
      typeof dashP === 'number' ||
      typeof dashC === 'number' ||
      typeof dashF === 'number'
    ) {
      return {
        protein: Number(dashP ?? 0),
        carbs: Number(dashC ?? 0),
        fat: Number(dashF ?? 0),
        hasAnyMacro: true,
      };
    }

    let protein = 0;
    let carbs = 0;
    let fat = 0;
    let hasAnyMacro = false;

    for (const meal of allMeals) {
      if (
        typeof meal.total_protein_g === 'number' ||
        typeof meal.total_carbs_g === 'number' ||
        typeof meal.total_fat_g === 'number'
      ) {
        protein += Number(meal.total_protein_g ?? 0);
        carbs += Number(meal.total_carbs_g ?? 0);
        fat += Number(meal.total_fat_g ?? 0);
        hasAnyMacro = true;
        continue;
      }
      for (const item of meal.items ?? []) {
        if (typeof item.protein_g === 'number') {
          protein += item.protein_g;
          hasAnyMacro = true;
        }
        if (typeof item.carbs_g === 'number') {
          carbs += item.carbs_g;
          hasAnyMacro = true;
        }
        if (typeof item.fat_g === 'number') {
          fat += item.fat_g;
          hasAnyMacro = true;
        }
      }
    }

    return {
      protein,
      carbs,
      fat,
      hasAnyMacro: hasAnyMacro || allMeals.length === 0,
    };
  }, [allMeals, dashboard]);

  const totalBurnedKcal = useMemo(
    () =>
      Math.round(
        workouts.reduce((sum, w) => sum + Number(w.burned_kcal ?? 0), 0),
      ),
    [workouts],
  );

  const totalWorkoutMinutes = useMemo(
    () =>
      Math.round(
        workouts.reduce((sum, w) => sum + Number(w.duration_minutes ?? 0), 0),
      ),
    [workouts],
  );

  return {
    today: todayIso(),
    date,
    setDate,
    mealsByType,
    allMeals,
    totalKcal,
    dailyKcalTarget,
    macros,
    workouts,
    totalBurnedKcal,
    totalWorkoutMinutes,
    adherence,
    workoutStates,
    loading,
    error,
    reload,
    retry,
  };
}
