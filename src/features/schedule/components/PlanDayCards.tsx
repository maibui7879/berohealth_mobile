import { Pressable, Text, View } from 'react-native';
import Check from 'lucide-react-native/icons/check';
import Clock3 from 'lucide-react-native/icons/clock-3';
import Footprints from 'lucide-react-native/icons/footprints';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Utensils from 'lucide-react-native/icons/utensils';
import Ban from 'lucide-react-native/icons/ban';
import { ChevronRight } from 'lucide-react-native';
import { Card, colors } from '../../../components';
import type {
  NutritionPlanDay,
  NutritionPlanMeal,
  NutritionPlanWorkout,
  PlanMealStateResponse,
  PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import { planWorkouts } from '../hooks/useSchedule';
import { amount, mealNames, shortDate } from '../plan-display';

export function PlanBadge({
  label,
  positive = false,
  danger = false,
}: {
  label: string;
  positive?: boolean;
  danger?: boolean;
}) {
  const color = danger
    ? colors.danger
    : positive
    ? colors.primary
    : colors.mutedText;
  const Icon = danger ? Ban : positive ? Check : Clock3;
  return (
    <View
      className={`self-start flex-row items-center gap-ui-xs px-ui-xs py-ui-xs rounded-ui-round border ${
        danger
          ? 'bg-brand-dangerTint border-transparent'
          : positive
          ? 'bg-brand-primaryTint border-transparent'
          : 'bg-brand-background border-brand-border'
      }`}
    >
      <Icon size={12} color={color} />
      <Text
        className={`text-ui-labelSm ${
          danger
            ? 'text-brand-danger'
            : positive
            ? 'text-brand-primary'
            : 'text-brand-mutedText'
        }`}
      >
        {label}
      </Text>
    </View>
  );
}

function SectionHeading({
  title,
  caption,
  workout = false,
}: {
  title: string;
  caption: string;
  workout?: boolean;
}) {
  const Icon = workout ? Dumbbell : Utensils;
  return (
    <View className="flex-row flex-wrap items-center justify-between gap-ui-sm">
      <View className="flex-row items-center gap-ui-xs">
        <Icon size={18} color={colors.primary} />
        <Text className="text-ui-titleMd text-brand-text">{title}</Text>
      </View>
      <Text className="text-ui-labelSm text-brand-mutedText">{caption}</Text>
    </View>
  );
}

export function PlanDayCards({
  selectedDay,
  plannedKcal,
  selectedDate,
  today,
  mealStates,
  workoutStates,
  progressLoading = false,
  onMealPress,
  onWorkoutPress,
}: {
  selectedDay?: NutritionPlanDay;
  plannedKcal?: number;
  selectedDate: string;
  today: string;
  mealStates: PlanMealStateResponse[];
  workoutStates: PlanWorkoutStateResponse[];
  progressLoading?: boolean;
  onMealPress: (meal: NutritionPlanMeal, index: number) => void;
  onWorkoutPress: (workout: NutritionPlanWorkout, index: number) => void;
}) {
  const meals = selectedDay?.meals ?? [];
  const workouts = planWorkouts(selectedDay);
  return (
    <>
      <SectionHeading
        title="Ăn uống"
        caption={`${meals.length} bữa · ${amount(plannedKcal, 'kcal')} dự kiến`}
      />
      {meals.length ? (
        meals.map((meal, index) => {
          const state = mealStates.find(item => item.meal_index === index);
          const positive = state?.status === 'FINISHED';
          const label =
            selectedDate > today
              ? 'Chưa đến ngày ăn'
              : !state
              ? progressLoading
                ? 'Đang tải'
                : 'Chưa tải được'
              : state.status === 'FINISHED'
              ? 'Đã ghi nhận'
              : state.status === 'IN_PROGRESS'
              ? 'Ghi nhận một phần'
              : state.status === 'SKIPPED'
              ? 'Đã bỏ qua'
              : 'Chưa ghi nhận';
          const time =
            meal.scheduled_time ??
            selectedDay?.schedule?.find(
              item => item.type === 'MEAL' && item.key === meal.meal_type,
            )?.start_time ??
            '—';
          return (
            <Pressable
              key={`${meal.meal_type}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Xem ${
                mealNames[meal.meal_type ?? ''] ?? 'bữa ăn'
              }: ${meal.suggestion ?? ''}`}
              onPress={() => onMealPress(meal, index)}
            >
              <Card className="gap-ui-sm">
                <View className="flex-row flex-wrap items-center justify-between gap-ui-xs">
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    <Text className="text-ui-bodySm text-brand-primary">
                      {mealNames[meal.meal_type ?? ''] ?? 'Bữa ăn'}
                    </Text>{' '}
                    · {time}
                  </Text>
                  <PlanBadge label={label} positive={positive} />
                </View>
                <Text className="text-ui-bodyMd font-semibold text-brand-text">
                  {meal.suggestion || 'Chưa có tên món ăn'}
                </Text>
                <View className="flex-row items-center justify-between gap-ui-sm">
                  <Text className="text-ui-labelSm text-brand-mutedText flex-1">
                    Tham chiếu: {amount(meal.weight_g, 'g')} ·{' '}
                    {amount(meal.kcal ?? meal.estimated_kcal, 'kcal')} dự kiến
                  </Text>
                  <ChevronRight size={16} color={colors.mutedText} />
                </View>
              </Card>
            </Pressable>
          );
        })
      ) : (
        <Card>
          <Text className="text-ui-bodySm text-brand-mutedText">
            Chưa có bữa ăn trong ngày này.
          </Text>
        </Card>
      )}
      <SectionHeading
        title="Tập luyện"
        caption={`${
          selectedDate === today ? 'Hôm nay' : shortDate(selectedDate)
        } · ${workouts.length} buổi`}
        workout
      />
      {workouts.length ? (
        workouts.map((workout, index) => {
          const state = workoutStates.find(
            item => item.workout_index === index,
          );
          const start = workout.start_time ?? workout.scheduled_time ?? '—';
          return (
            <Pressable
              key={`${workout.activity}-${index}`}
              accessibilityRole="button"
              accessibilityLabel={`Xem buổi tập ${workout.activity ?? ''}`}
              onPress={() => onWorkoutPress(workout, index)}
            >
              <Card className="flex-row items-center gap-ui-sm">
                <View className="w-ui-minTouchTarget h-ui-minTouchTarget rounded-ui-md bg-brand-primaryTint items-center justify-center">
                  <Footprints size={22} color={colors.primary} />
                </View>
                <View className="flex-1 gap-ui-xs">
                  <Text className="text-ui-bodyMd font-semibold text-brand-text">
                    {workout.activity || 'Buổi tập'}
                  </Text>
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    {start} · {amount(workout.duration_minutes, 'phút')} ·{' '}
                    {amount(workout.burned_kcal, 'kcal')} dự kiến
                  </Text>
                  <PlanBadge
                    positive={state?.status === 'COMPLETED'}
                    label={
                      selectedDate > today
                        ? 'Chưa đến ngày tập'
                        : !state
                        ? progressLoading
                          ? 'Đang tải'
                          : 'Chưa tải được'
                        : state.status === 'COMPLETED'
                        ? 'Đã hoàn thành'
                        : state.status === 'SKIPPED'
                        ? 'Đã bỏ qua'
                        : 'Chưa ghi nhận'
                    }
                  />
                </View>
                <ChevronRight size={16} color={colors.mutedText} />
              </Card>
            </Pressable>
          );
        })
      ) : (
        <Card>
          <Text className="text-ui-bodySm text-brand-mutedText">
            Ngày nghỉ ngơi và hồi phục.
          </Text>
        </Card>
      )}
    </>
  );
}
