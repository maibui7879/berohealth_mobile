import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Sparkles from 'lucide-react-native/icons/sparkles';
import Utensils from 'lucide-react-native/icons/utensils';
import { Alert, Button, Card, Screen, colors } from '../../../components';
import type {
  SuggestPlanDay,
  SuggestPlanResult,
} from '../../../core/services/ai.service';
import { amount, fullDate, mealNames, shortDate } from '../plan-display';

function displayFoods(suggestion: string) {
  return suggestion
    .replace(/\s*(?:&|\+)\s*/g, ', ')
    .replace(/\s+và\s+/gi, ', ')
    .replace(/\s*,\s*/g, ', ')
    .replace(/(?:,\s*)+/g, ', ')
    .trim();
}

function dayCalories(day: SuggestPlanDay) {
  return (
    day.total_kcal ??
    day.meals.reduce((total, meal) => total + (meal.kcal ?? 0), 0)
  );
}

function dayMacro(
  day: SuggestPlanDay,
  key: 'total_protein_g' | 'total_carbs_g' | 'total_fat_g',
  mealKey: 'protein_g' | 'carbs_g' | 'fat_g',
) {
  if (day[key] != null) return day[key];
  if (!day.meals.some(meal => meal[mealKey] != null)) return undefined;
  return day.meals.reduce((total, meal) => total + (meal[mealKey] ?? 0), 0);
}

function MacroValue({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) {
  return (
    <View className="flex-1 gap-ui-xs">
      <Text className="text-ui-labelSm text-brand-mutedText">{label}</Text>
      <Text className="text-ui-titleMd text-brand-text">
        {amount(value, 'g')}
      </Text>
    </View>
  );
}

function MealPreviewCard({ meal }: { meal: SuggestPlanDay['meals'][number] }) {
  const nutrition = [
    meal.weight_g != null ? amount(meal.weight_g, 'g') : null,
    meal.protein_g != null ? `Đạm ${amount(meal.protein_g, 'g')}` : null,
    meal.carbs_g != null ? `Tinh bột ${amount(meal.carbs_g, 'g')}` : null,
    meal.fat_g != null ? `Chất béo ${amount(meal.fat_g, 'g')}` : null,
  ].filter(Boolean);

  return (
    <Card className="gap-ui-xs">
      <View className="flex-row items-center justify-between gap-ui-sm">
        <Text className="flex-1 text-ui-labelSm text-brand-primary">
          {mealNames[meal.meal_type] ?? 'Bữa ăn'}
          {meal.scheduled_time ? ` · ${meal.scheduled_time}` : ''}
        </Text>
        <Text className="text-ui-labelSm text-brand-mutedText">
          {amount(meal.kcal, 'kcal')}
        </Text>
      </View>
      <Text className="text-ui-titleMd text-brand-text">
        {displayFoods(meal.suggestion)}
      </Text>
      <Text className="text-ui-bodySm text-brand-mutedText">
        {nutrition.length
          ? `Tham chiếu: ${nutrition.join(' · ')}`
          : 'Khẩu phần tham khảo'}
      </Text>
    </Card>
  );
}

export function PlanPreviewScreen({
  title,
  preview,
  applying,
  error,
  onBack,
  onApply,
}: {
  title: string;
  preview: SuggestPlanResult;
  applying: boolean;
  error: string | null;
  onBack: () => void;
  onApply: () => void;
}) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  useEffect(() => setSelectedIndex(0), [preview]);

  const days = preview.days;
  const selectedDay = days[selectedIndex] ?? days[0];
  const weekStart = Math.floor(selectedIndex / 7) * 7;
  const weekDays = days.slice(weekStart, weekStart + 7);
  const startDate = preview.start_date ?? days[0]?.date;
  const endDate = preview.end_date ?? days[days.length - 1]?.date;
  const duration = preview.duration_days || days.length;

  if (!selectedDay) return null;

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại thiết lập kế hoạch"
          disabled={applying}
          onPress={onBack}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronLeft size={19} color={colors.text} />
        </Pressable>
        <Text className="flex-1 text-ui-titleMd text-brand-text">
          Xem trước kế hoạch
        </Text>
      </View>

      <ScrollView
        contentContainerClassName="p-ui-md gap-ui-sm pb-ui-lg"
        showsVerticalScrollIndicator={false}
      >
        <Card className="gap-ui-sm">
          <View className="flex-row items-start justify-between gap-ui-sm">
            <View className="flex-1 gap-ui-xs">
              <View className="flex-row items-center gap-ui-xs">
                <CalendarDays size={14} color={colors.mutedText} />
                <Text className="text-ui-labelSm text-brand-mutedText">
                  {startDate && endDate
                    ? `${fullDate(startDate)} – ${fullDate(
                        endDate,
                      )} · ${duration} ngày`
                    : `${duration} ngày`}
                </Text>
              </View>
              <Text className="text-ui-titleMd text-brand-text">{title}</Text>
            </View>
            <View className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs rounded-ui-round bg-brand-primaryTint px-ui-sm">
              <Sparkles size={13} color={colors.primary} />
              <Text className="text-ui-labelSm text-brand-primary">
                Gợi ý từ AI
              </Text>
            </View>
          </View>
          <Text className="text-ui-bodySm text-brand-mutedText">
            {preview.goal_summary}
          </Text>
          <Text className="text-ui-labelLg text-brand-text">
            Dự kiến {amount(dayCalories(selectedDay), 'kcal/ngày')}
          </Text>
          <View className="flex-row gap-ui-sm border-t border-brand-border pt-ui-sm">
            <MacroValue
              label="Đạm"
              value={dayMacro(selectedDay, 'total_protein_g', 'protein_g')}
            />
            <MacroValue
              label="Tinh bột"
              value={dayMacro(selectedDay, 'total_carbs_g', 'carbs_g')}
            />
            <MacroValue
              label="Chất béo"
              value={dayMacro(selectedDay, 'total_fat_g', 'fat_g')}
            />
          </View>
        </Card>

        <Card padding="small" className="gap-ui-xs">
          <View className="flex-row items-center gap-ui-xs">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tuần trước"
              accessibilityState={{ disabled: weekStart === 0 }}
              disabled={weekStart === 0}
              onPress={() => setSelectedIndex(Math.max(0, weekStart - 7))}
              className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
            >
              <ChevronLeft
                size={17}
                color={weekStart === 0 ? colors.border : colors.text}
              />
            </Pressable>
            <View className="flex-1 items-center">
              <Text className="text-ui-labelLg text-brand-text">
                Tuần {Math.floor(weekStart / 7) + 1} (Ngày {weekDays[0]?.day} –{' '}
                {weekDays[weekDays.length - 1]?.day} / {duration})
              </Text>
              <Text className="text-ui-labelSm text-brand-mutedText">
                Đang xem: Ngày {selectedDay.day}
                {selectedDay.date ? ` · ${shortDate(selectedDay.date)}` : ''}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tuần sau"
              accessibilityState={{ disabled: weekStart + 7 >= days.length }}
              disabled={weekStart + 7 >= days.length}
              onPress={() =>
                setSelectedIndex(Math.min(days.length - 1, weekStart + 7))
              }
              className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
            >
              <ChevronRight
                size={17}
                color={
                  weekStart + 7 >= days.length ? colors.border : colors.text
                }
              />
            </Pressable>
          </View>
          <View className="flex-row">
            {weekDays.map((day, index) => {
              const dayIndex = weekStart + index;
              const selected = dayIndex === selectedIndex;
              return (
                <Pressable
                  key={`${day.day}:${day.date ?? ''}`}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn ngày ${day.day}${
                    day.date ? `, ${fullDate(day.date)}` : ''
                  }`}
                  accessibilityState={{ selected }}
                  onPress={() => setSelectedIndex(dayIndex)}
                  className={`min-w-0 flex-1 min-h-ui-minTouchTarget items-center justify-center rounded-ui-sm py-ui-xs ${
                    selected ? 'bg-brand-primary' : ''
                  }`}
                >
                  <Text
                    className={`text-ui-labelSm ${
                      selected ? 'text-brand-onPrimary' : 'text-brand-mutedText'
                    }`}
                  >
                    N{day.day}
                  </Text>
                  <Text
                    className={`text-ui-labelSm ${
                      selected ? 'text-brand-onPrimary' : 'text-brand-text'
                    }`}
                  >
                    {day.date ? shortDate(day.date) : `Ngày ${day.day}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <View className="flex-row items-center gap-ui-xs pt-ui-xs">
          <Utensils size={17} color={colors.primary} />
          <Text className="text-ui-titleMd text-brand-text">
            Bữa ăn ngày này
          </Text>
        </View>
        {selectedDay.meals.length ? (
          selectedDay.meals.map((meal, index) => (
            <MealPreviewCard key={`${meal.meal_type}:${index}`} meal={meal} />
          ))
        ) : (
          <Card>
            <Text className="text-ui-bodyMd text-brand-mutedText">
              Ngày này chưa có bữa ăn được đề xuất.
            </Text>
          </Card>
        )}

        <View className="flex-row items-center gap-ui-xs pt-ui-xs">
          <Dumbbell size={17} color={colors.primary} />
          <Text className="text-ui-titleMd text-brand-text">
            Buổi tập ngày này
          </Text>
        </View>
        {selectedDay.workout ? (
          <Card className="gap-ui-xs">
            <Text className="text-ui-titleMd text-brand-text">
              {selectedDay.workout.activity ?? 'Buổi tập'}
            </Text>
            <Text className="text-ui-bodySm text-brand-mutedText">
              {[
                selectedDay.workout.scheduled_time ??
                  selectedDay.workout.start_time,
                selectedDay.workout.duration_minutes != null
                  ? `${selectedDay.workout.duration_minutes} phút`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
            {selectedDay.workout.note ? (
              <Text className="text-ui-bodySm text-brand-mutedText">
                {selectedDay.workout.note}
              </Text>
            ) : null}
          </Card>
        ) : (
          <Card>
            <Text className="text-ui-bodyMd text-brand-mutedText">
              Ngày hồi phục
            </Text>
          </Card>
        )}
        {error ? <Alert tone="error" message={error} /> : null}
      </ScrollView>

      <View className="border-t border-brand-border bg-brand-surface p-ui-md gap-ui-sm">
        <Text className="text-ui-labelSm text-brand-mutedText">
          Lưu kế hoạch chưa tự ghi nhận bữa ăn hoặc buổi tập.
        </Text>
        <Button fullWidth loading={applying} onPress={onApply}>
          Lưu kế hoạch
        </Button>
      </View>
    </Screen>
  );
}
