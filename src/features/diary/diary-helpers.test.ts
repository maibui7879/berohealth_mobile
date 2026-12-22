import {
  extractUserAllergies,
  findPlanLinkForMeal,
  findPlanLinkForWorkout,
  formatActivityLabel,
  formatDiaryHeaderDate,
  formatDifficultyLabel,
  formatMacroValue,
  formatMuscleGroups,
  getMealWeightDisplay,
  getWorkoutDisplayTitle,
  normalizeAiSuggestedItem,
  normalizeCatalogFood,
  normalizeExerciseTemplate,
  normalizeFavoriteFood,
  shiftIsoDate,
} from './diary-helpers';
import type {
  DiaryMeal,
  PlanAdherenceResponse,
  PlanWorkoutStateResponse,
} from '../../core/services/nutrition.service';

describe('diary-helpers', () => {
  test('formats diary header dates relative to today', () => {
    expect(formatDiaryHeaderDate('2026-12-16', '2026-12-16')).toBe(
      'Hôm nay · 16/12/2026',
    );
    expect(formatDiaryHeaderDate('2026-12-15', '2026-12-16')).toBe(
      'Hôm qua · 15/12/2026',
    );
    expect(formatDiaryHeaderDate('2026-12-17', '2026-12-16')).toBe(
      'Ngày mai · 17/12/2026',
    );
    expect(formatDiaryHeaderDate('2026-12-10', '2026-12-16')).toBe(
      '10/12/2026',
    );
    expect(shiftIsoDate('2026-12-31', 1)).toBe('2027-01-01');
  });

  test('formats macro values and unknown weights with em dash', () => {
    expect(formatMacroValue(null)).toBe('—');
    expect(formatMacroValue(undefined)).toBe('—');
    expect(formatMacroValue(31)).toBe('31g');
    expect(formatMacroValue(3.64)).toBe('3.6g');
    expect(
      getMealWeightDisplay({
        items: [{ food_name_vi: 'Trà sữa', weight_g: null }],
      }),
    ).toBe('Gram: —');
    expect(
      getMealWeightDisplay({
        items: [
          { food_name_vi: 'Cơm', weight_g: 150 },
          { food_name_vi: 'Gà', weight_g: 110 },
        ],
      }),
    ).toBe('260g');
  });

  test('normalizes catalog, favorite, and AI suggested foods cleanly', () => {
    const catalog = normalizeCatalogFood({
      id: 'f-1',
      food_name_vi: 'Ức gà áp chảo',
      food_name_en: 'Pan-seared chicken breast',
      kcal_100g: 165,
      protein_100g: 31,
      carbs_100g: 0,
      fat_100g: 3.6,
      source: 'VDD',
    });
    expect(catalog.nameVi).toBe('Ức gà áp chảo');
    expect(catalog.isOfficialSource).toBe(true);
    expect(catalog.iconHint).toBe('drumstick');

    const fav = normalizeFavoriteFood({
      id: 'fav-1',
      food_id: 'f-1',
      display_name_vi: 'Cơm gạo lứt',
      kcal_per_100g: 111,
      protein_per_100g: 2.6,
      carbs_per_100g: 23,
      fat_per_100g: 0.9,
    });
    expect(fav.id).toBe('f-1');
    expect(fav.favoriteId).toBe('fav-1');
    expect(fav.kcalPer100g).toBe(111);
    expect(fav.iconHint).toBe('wheat');

    const ai = normalizeAiSuggestedItem({
      food_name_vi: 'Cá hồi áp chảo',
      estimated_kcal: 460,
      weight_g: 250,
      protein_g: 36,
      carbs_g: 5,
      fat_g: 24,
    });
    expect(ai.isAiEstimate).toBe(true);
    expect(ai.defaultWeightG).toBe(250);
    expect(ai.kcalPer100g).toBe(184);
  });

  test('matches plan check-in links and extracts allergies', () => {
    const meal: DiaryMeal = {
      id: 'meal-1',
      meal_type: 'LUNCH',
      items: [{ id: 'item-42', food_name_vi: 'Cơm gạo lứt', weight_g: 260 }],
    };
    const adherence = {
      date: '2026-12-16',
      plan_id: 'plan-9',
      actual: {
        meals: [
          {
            meal_type: 'LUNCH',
            kcal: 350,
            items: ['Cơm gạo lứt'],
            check_ins: [
              {
                item_id: 'item-42',
                plan_id: 'plan-9',
                date: '2026-12-16',
                meal_index: 1,
                item_index: 0,
                weight_g: 260,
              },
            ],
          },
        ],
      },
    } as unknown as PlanAdherenceResponse;

    expect(findPlanLinkForMeal(meal, adherence)).toEqual({
      planId: 'plan-9',
      date: '2026-12-16',
      mealIndex: 1,
      itemIndex: 0,
    });
    expect(findPlanLinkForMeal(meal, null)).toBeNull();
    expect(
      extractUserAllergies([{ allergen_name: 'Hải sản' }, { allergen_name: 'Đậu phộng' }]),
    ).toEqual(['Hải sản', 'Đậu phộng']);
  });

  test('normalizes workout templates, labels, and plan workout links', () => {
    expect(formatActivityLabel('WEIGHT_LIFTING')).toBe('Tập tạ');
    expect(formatActivityLabel('SWIMMING')).toBe('Bơi');
    expect(formatDifficultyLabel('EASY')).toBe('Cơ bản');
    expect(formatDifficultyLabel('MEDIUM')).toBe('Trung bình');
    expect(formatDifficultyLabel('HARD')).toBe('Nâng cao');
    expect(formatMuscleGroups(['LEGS', 'CARDIO'])).toBe('Chân & Tim mạch');
    expect(formatMuscleGroups([])).toBe('—');

    const tpl = normalizeExerciseTemplate({
      id: 'tpl-1',
      code: 'RUN-EASY-01',
      activity_type: 'RUNNING',
      name_vi: 'Chạy bộ nhịp đều',
      muscle_groups: ['LEGS', 'CARDIO'],
      difficulty: 'EASY',
      default_duration_minutes: 30,
      demo_video_url: 'https://example.com/run.mp4',
    });
    expect(tpl.activityLabel).toBe('Chạy bộ');
    expect(tpl.muscleGroupsLabel).toBe('Chân & Tim mạch');
    expect(tpl.difficultyLabel).toBe('Cơ bản');
    expect(tpl.defaultDurationMinutes).toBe(30);
    expect(tpl.demoVideoUrl).toBe('https://example.com/run.mp4');

    const workout = {
      id: 'w-99',
      activity_type: 'RUNNING',
      duration_minutes: 35,
      burned_kcal: 165,
      date: '2026-12-16',
    };
    const states: PlanWorkoutStateResponse[] = [
      {
        plan_id: 'plan-7',
        date: '2026-12-16',
        workout_index: 0,
        workout: { activity: 'Đi bộ nhanh ngoài trời', duration_minutes: 35 },
        status: 'COMPLETED',
        workout_id: 'w-99',
        completed_at: '2026-12-16T08:00:00Z',
        skipped_at: null,
      },
    ];
    const link = findPlanLinkForWorkout(workout, states);
    expect(link).toEqual({
      planId: 'plan-7',
      date: '2026-12-16',
      workoutIndex: 0,
      planActivityTitle: 'Đi bộ nhanh ngoài trời',
    });
    expect(getWorkoutDisplayTitle(workout, link)).toBe(
      'Đi bộ nhanh ngoài trời',
    );
    expect(getWorkoutDisplayTitle(workout, null)).toBe('Chạy bộ');
  });
});
