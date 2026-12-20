import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../core/auth';
import {
  nutritionService,
  type DailyDashboard,
  type DiaryMeal,
  type MacroTargets,
  type MealType,
  type PlanAdherenceResponse,
} from '../../../core/services/nutrition.service';
import {
  workoutService,
  type Workout,
} from '../../../core/services/workout.service';
import { MEAL_ORDER, getMealId, todayIso } from '../diary-helpers';

export interface DiaryMacroTotals {
  protein: number;
  carbs: number;
  fat: number;
  hasAnyMacro: boolean;
}

export function useDiaryDay(initialDate?: string) {
  const { user } = useAuth();
  const [date, setDate] = useState(() => initialDate ?? todayIso());
  const [dashboard, setDashboard] = useState<DailyDashboard | null>(null);
  const [historyMeals, setHistoryMeals] = useState<DiaryMeal[]>([]);
  const [targets, setTargets] = useState<MacroTargets | null>(null);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [adherence, setAdherence] = useState<PlanAdherenceResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  const reload = useCallback(() => {
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError(null);

    Promise.all([
      nutritionService.getDailyDashboard(date),
      nutritionService
        .searchHistory({ startDate: date, endDate: date })
        .catch(() => [] as DiaryMeal[]),
      workoutService.getWorkouts(date).catch(() => [] as Workout[]),
      nutritionService.getMacroTargets().catch(() => null),
      nutritionService
        .getActiveAdherence(date, controller.signal)
        .catch(() => null),
    ])
      .then(([daily, history, sessions, macroTargets, activeAdherence]) => {
        if (!active || controller.signal.aborted) return;
        setDashboard(daily);
        setHistoryMeals(Array.isArray(history) ? history : []);
        setWorkouts(Array.isArray(sessions) ? sessions : []);
        setTargets(macroTargets);
        setAdherence(activeAdherence);
      })
      .catch(reason => {
        if (!active || controller.signal.aborted) return;
        setError(
          reason instanceof Error
            ? reason.message
            : 'Không tải được dữ liệu nhật ký. Vui lòng thử lại.',
        );
        setDashboard(null);
        setHistoryMeals([]);
        setWorkouts([]);
        setAdherence(null);
      })
      .finally(() => {
        if (active && !controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [date, revision]);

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
          grouped[mealType].push({ ...meal, meal_type: meal.meal_type ?? mealType });
        }
      }
    }

    for (const meal of historyMeals) {
      const id = getMealId(meal);
      if (id && seen.has(id)) {
        // Merge items if dashboard entry lacked item details
        const type = meal.meal_type ?? 'SNACK';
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
      const type = meal.meal_type && MEAL_ORDER.includes(meal.meal_type)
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
    if (typeof dashboard?.total_kcal === 'number' && Number.isFinite(dashboard.total_kcal)) {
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
    adherence,
    loading,
    error,
    reload,
  };
}
