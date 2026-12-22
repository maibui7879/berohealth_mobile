import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  nutritionService,
  type DailyDashboard,
  type DiaryMeal,
  type PlanAdherenceResponse,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import { workoutService } from '../../../core/services/workout.service';
import { useDiaryDay } from './useDiaryDay';

jest.mock('../../../core/auth', () => ({
  useAuth: () => ({
    user: {
      profile: {
        daily_kcal_target: 1850,
      },
    },
  }),
}));

jest.mock('../../../core/services/nutrition.service', () => ({
  nutritionService: {
    getDailyDashboard: jest.fn(),
    searchHistory: jest.fn(),
    getMacroTargets: jest.fn(),
    getActiveAdherence: jest.fn(),
    getPlanWorkoutState: jest.fn(),
  },
}));

jest.mock('../../../core/services/workout.service', () => ({
  workoutService: {
    getWorkouts: jest.fn(),
  },
}));

const TODAY = '2026-12-16';
const PREV = '2026-12-15';

const sampleMeal = (id: string, kcal: number): DiaryMeal => ({
  id,
  meal_type: 'LUNCH',
  meal_kcal: kcal,
  items: [
    {
      id: `${id}-item`,
      food_name_vi: 'Cơm gạo lứt ức gà',
      estimated_kcal: kcal,
      weight_g: 260,
      protein_g: 32,
      carbs_g: 40,
      fat_g: 8,
    },
  ],
});

const dashboardFor = (date: string, kcal: number): DailyDashboard => ({
  date,
  total_kcal: kcal,
  diary: {
    LUNCH: [sampleMeal(`meal-${date}`, kcal)],
  },
});

let current: ReturnType<typeof useDiaryDay>;
let renderer: ReactTestRenderer.ReactTestRenderer | undefined;

function Probe() {
  current = useDiaryDay();
  return null;
}

const mount = async () => {
  await ReactTestRenderer.act(async () => {
    renderer = ReactTestRenderer.create(<Probe />);
  });
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 16, 12) });
  jest.clearAllMocks();
  jest
    .mocked(nutritionService.getDailyDashboard)
    .mockImplementation(async date => dashboardFor(date ?? TODAY, 540));
  jest.mocked(nutritionService.searchHistory).mockResolvedValue([]);
  jest
    .mocked(nutritionService.getMacroTargets)
    .mockResolvedValue({ daily_kcal_target: 1900 });
  jest
    .mocked(nutritionService.getActiveAdherence)
    .mockRejectedValue(new Error('No active plan'));
  jest.mocked(workoutService.getWorkouts).mockResolvedValue([]);
});

afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(() => renderer!.unmount());
  renderer = undefined;
  jest.useRealTimers();
});

test('loads today meals, macros, and targets without requiring an active plan', async () => {
  await mount();
  expect(current.date).toBe(TODAY);
  expect(current.loading).toBe(false);
  expect(current.error).toBeNull();
  expect(current.totalKcal).toBe(540);
  expect(current.dailyKcalTarget).toBe(1900);
  expect(current.macros).toEqual({
    protein: 32,
    carbs: 40,
    fat: 8,
    hasAnyMacro: true,
  });
  expect(current.adherence).toBeNull();
  expect(nutritionService.getDailyDashboard).toHaveBeenCalledWith(
    TODAY,
    expect.any(AbortSignal),
  );
  expect(workoutService.getWorkouts).toHaveBeenCalledWith(
    TODAY,
    expect.any(AbortSignal),
  );
});

test('caches macro targets across date switches instead of refetching on every day change', async () => {
  await mount();
  expect(nutritionService.getMacroTargets).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => current.setDate(PREV));
  expect(current.date).toBe(PREV);
  expect(nutritionService.getMacroTargets).toHaveBeenCalledTimes(1);
  expect(nutritionService.getDailyDashboard).toHaveBeenCalledWith(
    PREV,
    expect.any(AbortSignal),
  );
});

test('aborts in-flight requests on date switch and ignores late responses', async () => {
  let resolveSlowToday!: (value: DailyDashboard) => void;
  jest.mocked(nutritionService.getDailyDashboard).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        resolveSlowToday = resolve;
      }),
  );

  await mount();
  const firstSignal = jest.mocked(nutritionService.getDailyDashboard).mock
    .calls[0][1]!;

  jest
    .mocked(nutritionService.getDailyDashboard)
    .mockResolvedValueOnce(dashboardFor(PREV, 320));
  await ReactTestRenderer.act(async () => current.setDate(PREV));

  expect(firstSignal.aborted).toBe(true);
  expect(current.totalKcal).toBe(320);

  await ReactTestRenderer.act(async () =>
    resolveSlowToday(dashboardFor(TODAY, 999)),
  );
  expect(current.date).toBe(PREV);
  expect(current.totalKcal).toBe(320);
});

test('reports daily load error and recovers cleanly on retry without reloading targets', async () => {
  jest
    .mocked(nutritionService.getDailyDashboard)
    .mockRejectedValueOnce(new Error('Mất kết nối'));
  await mount();

  expect(current.error).toBe('Mất kết nối');
  expect(current.allMeals).toEqual([]);
  expect(nutritionService.getMacroTargets).toHaveBeenCalledTimes(1);

  await ReactTestRenderer.act(async () => current.retry());
  expect(current.error).toBeNull();
  expect(current.totalKcal).toBe(540);
  expect(nutritionService.getMacroTargets).toHaveBeenCalledTimes(1);
});

test('computes workout totals and resolves linked plan workout states', async () => {
  jest.mocked(workoutService.getWorkouts).mockResolvedValue([
    {
      id: 'w-1',
      activity_type: 'RUNNING',
      duration_minutes: 35,
      burned_kcal: 165,
      date: TODAY,
    },
    {
      id: 'w-2',
      activity_type: 'YOGA',
      duration_minutes: 20,
      burned_kcal: 120,
      date: TODAY,
    },
  ]);
  jest.mocked(nutritionService.getActiveAdherence).mockResolvedValue({
    date: TODAY,
    plan_id: 'plan-1',
    plan_day: {
      day: 1,
      workout: { activity: 'Đi bộ nhanh ngoài trời', duration_minutes: 35 },
    },
  } as unknown as PlanAdherenceResponse);
  jest.mocked(nutritionService.getPlanWorkoutState).mockResolvedValue({
    plan_id: 'plan-1',
    date: TODAY,
    workout_index: 0,
    workout: { activity: 'Đi bộ nhanh ngoài trời', duration_minutes: 35 },
    status: 'COMPLETED',
    workout_id: 'w-1',
    completed_at: '2026-12-16T08:00:00Z',
    skipped_at: null,
  } as PlanWorkoutStateResponse);

  await mount();
  expect(current.totalWorkoutMinutes).toBe(55);
  expect(current.totalBurnedKcal).toBe(285);
  expect(current.workoutStates).toHaveLength(1);
  expect(current.workoutStates[0].workout_id).toBe('w-1');
});
