import { BookOpen, CircleCheck, HeartPulse, Info } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { colors } from '../../../components';
import {
  nutritionService,
  type DailyDashboard,
  type DiaryMeal,
} from '../../../core/services/nutrition.service';
import {
  workoutService,
  type Workout,
} from '../../../core/services/workout.service';

function todayIso() {
  const value = new Date();
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(value.getDate()).padStart(2, '0')}`;
}

function shiftDate(value: string, offset: number) {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

function label(value: string) {
  const date = new Date(`${value}T00:00:00`);
  return `${date.getDate()}/${date.getMonth() + 1}`;
}

const mealNames: Record<string, string> = {
  BREAKFAST: 'Bữa sáng',
  LUNCH: 'Bữa trưa',
  DINNER: 'Bữa tối',
  SNACK: 'Bữa phụ',
};

export function DiaryScreen() {
  const [date, setDate] = useState(todayIso());
  const [dashboard, setDashboard] = useState<DailyDashboard | null>(null);
  const [meals, setMeals] = useState<DiaryMeal[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      nutritionService.getDailyDashboard(date),
      nutritionService.searchHistory({ startDate: date, endDate: date }),
      workoutService.getWorkouts(date),
    ])
      .then(([daily, history, sessions]) => {
        if (!active) return;
        setDashboard(daily);
        setMeals(history);
        setWorkouts(sessions);
      })
      .catch(() => {
        if (active) {
          setDashboard(null);
          setMeals([]);
          setWorkouts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [date]);

  const totalKcal = Math.round(
    dashboard?.total_kcal ??
      meals.reduce((total, meal) => total + Number(meal.meal_kcal ?? 0), 0),
  );
  const totalBurned = Math.round(
    workouts.reduce(
      (total, workout) => total + Number(workout.burned_kcal ?? 0),
      0,
    ),
  );

  return (
    <View className="flex-1">
      <View className="border-b border-[#E9ECE9] bg-white px-5 py-3">
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
        >
          {[-2, -1, 0, 1, 2].map(offset => {
            const value = shiftDate(todayIso(), offset);
            const active = value === date;
            return (
              <Pressable
                key={value}
                onPress={() => setDate(value)}
                className={`min-w-[58px] items-center rounded-xl px-3 py-2 ${
                  active ? 'bg-[#226B4D]' : 'bg-[#F3F6F3]'
                }`}
              >
                <Text
                  className={`text-[11px] ${
                    active ? 'text-white' : 'text-[#717873]'
                  }`}
                >
                  {offset === 0 ? 'Hôm nay' : label(value)}
                </Text>
                <Text
                  className={`mt-1 text-[14px] font-bold ${
                    active ? 'text-white' : 'text-[#24312B]'
                  }`}
                >
                  {value.slice(-2)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-5 flex-row items-end justify-between">
          <View>
            <Text className="text-[21px] font-bold text-[#202824]">
              Nhật ký ngày {label(date)}
            </Text>
            <Text className="mt-1 text-[13px] text-[#717873]">
              Theo dõi những gì bạn đã ăn và đã tập
            </Text>
          </View>
          <HeartPulse size={24} color={colors.primary} />
        </View>
        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator color={colors.primary} />
            <Text className="mt-3 text-sm text-[#717873]">
              Đang tải nhật ký…
            </Text>
          </View>
        ) : (
          <>
            <View className="mb-5 flex-row gap-3">
              <View className="flex-1 rounded-xl bg-white p-4">
                <Text className="text-[12px] text-[#717873]">Đã nạp</Text>
                <Text className="mt-1 text-[23px] font-bold text-[#24312B]">
                  {totalKcal}
                  <Text className="text-[13px] font-medium text-[#717873]">
                    {' '}
                    kcal
                  </Text>
                </Text>
              </View>
              <View className="flex-1 rounded-xl bg-[#FFF2F4] p-4">
                <Text className="text-[12px] text-[#9C2632]">Đã đốt</Text>
                <Text className="mt-1 text-[23px] font-bold text-[#9C2632]">
                  {totalBurned}
                  <Text className="text-[13px] font-medium text-[#B56A73]">
                    {' '}
                    kcal
                  </Text>
                </Text>
              </View>
            </View>
            <Text className="mb-3 text-[17px] font-bold text-[#24312B]">
              Bữa ăn
            </Text>
            {meals.length ? (
              meals.map((meal, index) => (
                <View
                  key={`${meal.id ?? meal.meal_type}-${index}`}
                  className="mb-3 flex-row items-center rounded-xl bg-white px-4 py-3"
                >
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-lg bg-[#FFF8E9]">
                    <BookOpen size={19} color="#C58B15" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-semibold text-[#24312B]">
                      {mealNames[meal.meal_type ?? ''] ?? 'Bữa ăn'}
                    </Text>
                    <Text
                      className="mt-1 text-[12px] text-[#717873]"
                      numberOfLines={1}
                    >
                      {meal.summary ??
                        meal.items
                          ?.map(item => item.food_name_vi)
                          .filter(Boolean)
                          .join(', ') ??
                        'Chưa có mô tả'}
                    </Text>
                  </View>
                  <Text className="text-[13px] font-semibold text-[#52605A]">
                    {Math.round(meal.meal_kcal ?? 0)} kcal
                  </Text>
                </View>
              ))
            ) : (
              <View className="mb-5 rounded-xl border border-dashed border-[#D7DED8] px-4 py-6">
                <Text className="text-center text-[14px] text-[#717873]">
                  Chưa ghi nhận bữa ăn nào.
                </Text>
              </View>
            )}
            <Text className="mb-3 mt-3 text-[17px] font-bold text-[#24312B]">
              Luyện tập
            </Text>
            {workouts.length ? (
              workouts.map(workout => (
                <View
                  key={workout.id}
                  className="mb-3 flex-row items-center rounded-xl bg-white px-4 py-3"
                >
                  <View className="mr-3 h-10 w-10 items-center justify-center rounded-lg bg-[#FFF2F4]">
                    <HeartPulse size={19} color="#B4232D" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[15px] font-semibold text-[#24312B]">
                      {workout.activity_type}
                    </Text>
                    <Text className="mt-1 text-[12px] text-[#717873]">
                      {workout.duration_minutes} phút
                    </Text>
                  </View>
                  <Text className="text-[13px] font-semibold text-[#9C2632]">
                    -{Math.round(workout.burned_kcal)} kcal
                  </Text>
                </View>
              ))
            ) : (
              <View className="rounded-xl border border-dashed border-[#D7DED8] px-4 py-6">
                <View className="items-center">
                  <Info size={21} color="#717873" />
                  <Text className="mt-2 text-center text-[14px] text-[#717873]">
                    Chưa ghi nhận buổi tập nào.
                  </Text>
                </View>
              </View>
            )}
            <View className="mt-5 flex-row items-center gap-2 rounded-xl bg-[#EEF6F0] px-4 py-3">
              <CircleCheck size={18} color={colors.primary} />
              <Text className="flex-1 text-[12px] leading-5 text-[#52605A]">
                Nhật ký giúp BeroHealth đánh giá mức độ bám sát kế hoạch và điều
                chỉnh gợi ý phù hợp hơn.
              </Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
