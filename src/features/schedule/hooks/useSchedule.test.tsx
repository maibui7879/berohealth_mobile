import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import {
  nutritionService,
  type NutritionPlan,
  type PlanAdherenceResponse,
  type PlanMealStateResponse,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import { useSchedule } from './useSchedule';

jest.mock('../../../core/services/nutrition.service', () => ({
  nutritionService: {
    listPlans: jest.fn(),
    getPlanAdherence: jest.fn(),
    getPlanMealState: jest.fn(),
    getPlanWorkoutState: jest.fn(),
  },
}));

const TODAY = '2026-12-16';
const NEXT = '2026-12-17';
const plan: NutritionPlan = {
  id: 'plan-1',
  status: 'ACTIVE',
  date_from: TODAY,
  date_to: NEXT,
  items: [1, 2].map(day => ({
    day,
    meals: [{ meal_type: 'BREAKFAST', kcal: 400 }],
    workout: [{ activity: 'Đi bộ' }, { activity: 'Giãn cơ' }],
  })),
};
const macros = {
  total_protein_g: null,
  total_carbs_g: null,
  total_fat_g: null,
  macros_complete: false,
};
const progress = (date: string): PlanAdherenceResponse => ({
  date,
  plan_id: plan.id,
  plan_day: plan.items![date === TODAY ? 0 : 1],
  planned: { kcal: 400, meals: [], workout: null, ...macros },
  actual: {
    kcal: 200,
    kcal_diff: -200,
    meals: [],
    workouts: [],
    workout_minutes: 0,
    water_ml: 0,
    water_target_ml: 2000,
    weight_kg: null,
    ...macros,
  },
  scores: { kcal: null, workout: null, water: null, overall: null },
  verdict: 'NO_DATA',
});
let current: ReturnType<typeof useSchedule>;
let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
function Probe() {
  current = useSchedule();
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
  jest.mocked(nutritionService.listPlans).mockResolvedValue([plan]);
  jest
    .mocked(nutritionService.getPlanAdherence)
    .mockImplementation(async (_, date) => progress(date));
  jest.mocked(nutritionService.getPlanMealState).mockImplementation(
    async (_, date, index) =>
      ({
        date,
        meal_index: index,
        status: 'NOT_STARTED',
      } as PlanMealStateResponse),
  );
  jest.mocked(nutritionService.getPlanWorkoutState).mockImplementation(
    async (_, date, index) =>
      ({
        date,
        workout_index: index,
        status: 'PLANNED',
      } as PlanWorkoutStateResponse),
  );
});
afterEach(async () => {
  if (renderer) await ReactTestRenderer.act(() => renderer!.unmount());
  renderer = undefined;
  jest.useRealTimers();
});

test('opens on today and loads progress and each meal/workout by its original index', async () => {
  await mount();
  expect(current.selectedDate).toBe(TODAY);
  expect(current.adherence?.date).toBe(TODAY);
  expect(current.loading).toBe(false);
  expect(nutritionService.getPlanMealState).toHaveBeenCalledWith(
    plan.id,
    TODAY,
    0,
    expect.any(AbortSignal),
  );
  expect(nutritionService.getPlanWorkoutState).toHaveBeenCalledWith(
    plan.id,
    TODAY,
    1,
    expect.any(AbortSignal),
  );
  expect(current.workoutStates).toHaveLength(2);
});

test('selects the active plan that covers today when multiple active plans exist', async () => {
  const futurePlan: NutritionPlan = {
    ...plan,
    id: 'future-plan',
    date_from: '2026-12-28',
    date_to: '2027-01-03',
  };
  jest.mocked(nutritionService.listPlans).mockResolvedValue([futurePlan, plan]);

  await mount();

  expect(current.plan?.id).toBe(plan.id);
  expect(nutritionService.getPlanAdherence).toHaveBeenCalledWith(
    plan.id,
    TODAY,
    expect.any(AbortSignal),
  );
});

test('changes date only on selection and keeps that selection when reloading the plan', async () => {
  await mount();
  await ReactTestRenderer.act(async () => current.setSelectedDate(NEXT));
  expect(current.futureDay).toBe(true);
  expect(current.adherence).toBeNull();
  expect(current.selectedDay).toBe(plan.items![1]);
  expect(current.progressLoading).toBe(false);
  expect(current.dayError).toBeNull();
  expect(nutritionService.getPlanWorkoutState).toHaveBeenCalledTimes(2);
  expect(nutritionService.getPlanAdherence).toHaveBeenCalledTimes(1);
  expect(nutritionService.listPlans).toHaveBeenCalledTimes(1);
  jest.mocked(nutritionService.listPlans).mockResolvedValue([{ ...plan }]);
  await ReactTestRenderer.act(async () => current.reload());
  expect(current.selectedDate).toBe(NEXT);
  expect(current.adherence).toBeNull();
});

test('keeps the plan but clears daily progress outside its date range', async () => {
  await mount();
  await ReactTestRenderer.act(async () =>
    current.setSelectedDate('2026-12-18'),
  );
  expect(current.outsidePlan).toBe(true);
  expect(current.plan?.id).toBe(plan.id);
  expect(current.adherence).toBeNull();
  expect(current.mealStates).toEqual([]);
  expect(current.loading).toBe(false);
  expect(nutritionService.getPlanAdherence).toHaveBeenCalledTimes(1);
});

test('distinguishes no active plan from a failed request', async () => {
  jest.mocked(nutritionService.listPlans).mockResolvedValue([]);
  await mount();
  expect(current.plan).toBeNull();
  expect(current.error).toBeNull();
  expect(current.outsidePlan).toBe(false);
  expect(current.loading).toBe(false);
  expect(nutritionService.getPlanAdherence).not.toHaveBeenCalled();
});

test('aborts the old date and ignores its late response', async () => {
  let resolveOld!: (value: PlanAdherenceResponse) => void;
  jest.mocked(nutritionService.getPlanAdherence).mockImplementationOnce(
    () =>
      new Promise(resolve => {
        resolveOld = resolve;
      }),
  );
  await mount();
  const oldSignal = jest.mocked(nutritionService.getPlanAdherence).mock
    .calls[0][2]!;
  await ReactTestRenderer.act(async () => current.setSelectedDate(NEXT));
  expect(oldSignal.aborted).toBe(true);
  expect(current.adherence).toBeNull();
  await ReactTestRenderer.act(async () => resolveOld(progress(TODAY)));
  expect(current.selectedDate).toBe(NEXT);
  expect(current.adherence).toBeNull();
});

test('retries daily progress without resetting the date or reloading the plan', async () => {
  jest
    .mocked(nutritionService.getPlanAdherence)
    .mockRejectedValueOnce(new Error('offline'));
  jest
    .mocked(nutritionService.getPlanWorkoutState)
    .mockRejectedValueOnce(new Error('server 500'));
  await mount();
  expect(current.error).toContain('Chưa xem được');
  expect(current.adherence).toBeNull();
  expect(current.selectedDay).toBe(plan.items![0]);
  expect(current.planError).toBeNull();
  expect(current.dayError).toContain('Bạn vẫn có thể xem lịch');
  expect(current.dayError).not.toContain('HTTP');
  expect(current.mealStates).toHaveLength(1);
  expect(current.workoutStates).toHaveLength(1);
  expect(current.workoutStates[0].workout_index).toBe(1);
  await ReactTestRenderer.act(async () => current.retry());
  expect(current.error).toBeNull();
  expect(current.adherence?.date).toBe(TODAY);
  expect(current.workoutStates).toHaveLength(2);
  expect(nutritionService.listPlans).toHaveBeenCalledTimes(1);
});

test('reports plan loading failure and can retry it', async () => {
  jest
    .mocked(nutritionService.listPlans)
    .mockRejectedValueOnce(new Error('offline'));
  await mount();
  expect(current.error).toContain('Không thể tải kế hoạch');
  expect(nutritionService.getPlanAdherence).not.toHaveBeenCalled();
  await ReactTestRenderer.act(async () => current.retry());
  expect(current.error).toBeNull();
  expect(current.plan?.id).toBe(plan.id);
});
