import {
  BookOpen,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { colors } from '../../../components';
import {
  aiService,
  type SuggestPlanResult,
} from '../../../core/services/ai.service';
import {
  nutritionService,
  type NutritionPlan,
  type NutritionPlanDay,
  type PlanScheduleEntry,
} from '../../../core/services/nutrition.service';

const monthNames = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
];
const weekLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function toIso(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function PlanPreviewModal({
  preview,
  visible,
  applying,
  onClose,
  onApply,
}: {
  preview: SuggestPlanResult | null;
  visible: boolean;
  applying: boolean;
  onClose: () => void;
  onApply: () => void;
}) {
  return (
    <Modal visible={visible && preview !== null} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/35">
        <View className="max-h-[88%] rounded-t-[24px] bg-[#F8FAF8] px-5 pb-8 pt-4">
          <View className="mb-3 h-1 w-10 self-center rounded-full bg-[#D6DDD7]" />
          <View className="flex-row items-start justify-between">
            <View className="flex-1"><Text className="text-[20px] font-bold text-[#24312B]">Xem trước kế hoạch</Text><Text className="mt-1 text-[13px] leading-5 text-[#717873]">{preview?.goal_summary}</Text></View>
            <Pressable onPress={onClose} className="px-2 py-1"><Text className="font-semibold text-[#717873]">Đóng</Text></Pressable>
          </View>
          <ScrollView className="mt-4" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 12 }}>
            {preview?.days.slice(0, 7).map(day => <View key={`${day.day}-${day.date}`} className="mb-3 rounded-xl border border-[#DCE8DF] bg-white p-3"><Text className="text-[15px] font-bold text-[#24312B]">Ngày {day.day}{day.date ? ` · ${day.date}` : ''}</Text><View className="mt-3 gap-2">{day.meals.map((meal, index) => <View key={`${meal.meal_type}-${index}`} className="rounded-lg bg-[#FFF8E9] px-3 py-2.5"><View className="flex-row items-center justify-between"><Text className="text-[12px] font-semibold text-[#8D6816]">{meal.scheduled_time ?? '--:--'} · {meal.meal_type}</Text><Text className="text-[12px] font-semibold text-[#8D6816]">{meal.kcal} kcal</Text></View><Text className="mt-1 text-[14px] text-[#38433E]">{meal.suggestion}</Text></View>)}{day.workout ? <View className="rounded-lg bg-[#FFF2F4] px-3 py-2.5"><View className="flex-row items-center justify-between"><Text className="text-[12px] font-semibold text-[#9C2632]">{day.workout.start_time ?? day.workout.scheduled_time ?? '--:--'} · WORKOUT</Text><Text className="text-[12px] font-semibold text-[#9C2632]">{day.workout.duration_minutes ?? 0} phút</Text></View><Text className="mt-1 text-[14px] text-[#38433E]">{day.workout.activity ?? 'Luyện tập'}{day.workout.end_time ? ` · kết thúc ${day.workout.end_time}` : ''}</Text></View> : <View className="rounded-lg bg-[#F3F6F3] px-3 py-2.5"><Text className="text-[13px] text-[#717873]">Ngày hồi phục</Text></View>}</View></View>)}
          </ScrollView>
          <Pressable onPress={onApply} disabled={applying} className="mt-1 items-center rounded-xl bg-[#226B4D] py-3 active:opacity-80 disabled:opacity-60"><Text className="text-[14px] font-bold text-white">{applying ? 'Đang áp dụng…' : 'Áp dụng kế hoạch'}</Text></Pressable>
        </View>
      </View>
    </Modal>
  );
}

function fromIso(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function weekOf(date: Date) {
  const mondayOffset = (date.getDay() + 6) % 7;
  const monday = new Date(date);
  monday.setDate(date.getDate() - mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const item = new Date(monday);
    item.setDate(monday.getDate() + index);
    return item;
  });
}

function displayDate(value: string) {
  const date = fromIso(value);
  return `${weekLabels[(date.getDay() + 6) % 7]}, ${String(
    date.getDate(),
  ).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(
    2,
    '0',
  )}/${date.getFullYear()}`;
}

function entriesFor(day?: NutritionPlanDay): PlanScheduleEntry[] {
  if (!day) return [];
  if (day.schedule?.length) return day.schedule;
  return [
    ...(day.meals ?? []).map(meal => ({
      type: 'MEAL' as const,
      key: String(meal.meal_type ?? 'MEAL'),
      title: String(meal.suggestion ?? 'Bữa ăn'),
      start_time: String(meal.scheduled_time ?? '--:--'),
      end_time: String(meal.scheduled_time ?? '--:--'),
    })),
    ...(day.workout
      ? [
          {
            type: 'WORKOUT' as const,
            key: String(day.workout.activity ?? 'WORKOUT'),
            title: String(day.workout.activity ?? 'Buổi tập'),
            start_time: String(
              day.workout.start_time ?? day.workout.scheduled_time ?? '--:--',
            ),
            end_time: String(
              day.workout.end_time ?? day.workout.scheduled_time ?? '--:--',
            ),
          },
        ]
      : []),
  ].sort((a, b) => a.start_time.localeCompare(b.start_time));
}

export function ScheduleScreen() {
  const today = toIso(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<SuggestPlanResult | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [detail, setDetail] = useState<{
    title: string;
    time: string;
    description: string;
    accent: 'meal' | 'workout';
  } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    nutritionService
      .listPlans({ status: 'ACTIVE' })
      .then(value => {
        if (active) setPlans(value);
      })
      .catch(() => {
        if (active) setError('Không thể tải lịch hiện tại.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selected = fromIso(selectedDate);
  const dates = useMemo(() => weekOf(selected), [selectedDate]);
  const activePlan = plans[0];
  const planDays = activePlan?.items ?? [];
  const selectedDay =
    planDays.find(day => day.date === selectedDate) ??
    planDays.find(
      day =>
        day.day ===
        Math.floor(
          (selected.getTime() -
            fromIso(activePlan?.date_from ?? selectedDate).getTime()) /
            86400000,
        ) +
          1,
    );
  const entries = entriesFor(selectedDay);

  const changeMonth = (amount: number) => {
    const next = new Date(
      selected.getFullYear(),
      selected.getMonth() + amount,
      1,
    );
    setSelectedDate(toIso(next));
  };

  const generatePreview = async () => {
    setGenerating(true);
    setError(null);
    try {
      setPreview(
        await aiService.suggestPlanWith({
          duration_days: 1,
          start_date: today,
        }),
      );
    } catch {
      setError('Không thể tạo kế hoạch lúc này. Vui lòng thử lại.');
    } finally {
      setGenerating(false);
    }
  };

  const applyPreview = async () => {
    if (!preview?.days.length || applying) return;
    setApplying(true);
    try {
      const startDate = preview.start_date ?? preview.days[0]?.date ?? today;
      const endDate =
        preview.end_date ??
        preview.days[preview.days.length - 1]?.date ??
        startDate;
      await nutritionService.createPlan({
        date_from: startDate,
        date_to: endDate,
        title: 'Kế hoạch BeroHealth',
        goal_summary: preview.goal_summary,
        items: preview.days,
      });
      setPreview(null);
      setPreviewOpen(false);
      setSelectedDate(startDate);
      const refreshed = await nutritionService.listPlans({ status: 'ACTIVE' });
      setPlans(refreshed);
      Alert.alert(
        'Đã áp dụng kế hoạch',
        'Kế hoạch hiện tại đã được cập nhật cho bạn.',
      );
    } catch {
      Alert.alert(
        'Chưa thể áp dụng',
        'Không thể lưu kế hoạch. Vui lòng thử lại.',
      );
    } finally {
      setApplying(false);
    }
  };

  const openEntry = (entry: PlanScheduleEntry) => {
    const meal = selectedDay?.meals?.find(
      item => String(item.meal_type) === entry.key,
    );
    const workout = selectedDay?.workout;
    setDetail({
      title: entry.title,
      time:
        entry.end_time !== entry.start_time
          ? `${entry.start_time} – ${entry.end_time}`
          : entry.start_time,
      description:
        entry.type === 'WORKOUT'
          ? `${workout?.duration_minutes ?? ''} phút${
              workout?.note ? ` · ${workout.note}` : ''
            }`
          : `${meal?.kcal ?? ''} kcal${
              meal?.protein_g ? ` · ${meal.protein_g}g protein` : ''
            }`,
      accent: entry.type === 'WORKOUT' ? 'workout' : 'meal',
    });
  };

  return (
    <View className="flex-1">
      <View className="border-b border-[#E9ECE9] bg-white px-5 pb-4 pt-1">
        <View className="flex-row items-center justify-between">
          <Pressable
            accessibilityLabel="Tháng trước"
            onPress={() => changeMonth(-1)}
            className="h-10 w-10 items-center justify-center active:opacity-60"
          >
            <ChevronLeft size={21} color={colors.mutedText} />
          </Pressable>
          <Text className="text-[18px] font-bold text-[#24312B]">
            {monthNames[selected.getMonth()]} {selected.getFullYear()}
          </Text>
          <Pressable
            accessibilityLabel="Tháng sau"
            onPress={() => changeMonth(1)}
            className="h-10 w-10 items-center justify-center active:opacity-60"
          >
            <ChevronRight size={21} color={colors.mutedText} />
          </Pressable>
        </View>
        <View className="mt-3 flex-row justify-between">
          {dates.map((date, index) => {
            const value = toIso(date);
            const isSelected = value === selectedDate;
            const isToday = value === today;
            return (
              <Pressable
                key={value}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => setSelectedDate(value)}
                className="items-center gap-2"
              >
                <Text className="text-[12px] font-medium text-[#717873]">
                  {weekLabels[index]}
                </Text>
                <View
                  className={`h-9 w-9 items-center justify-center rounded-full ${
                    isSelected
                      ? 'bg-[#B4232D]'
                      : isToday
                      ? 'border border-[#B4232D]'
                      : ''
                  }`}
                >
                  <Text
                    className={`text-[14px] ${
                      isSelected ? 'font-bold text-white' : 'text-[#24312B]'
                    }`}
                  >
                    {date.getDate()}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 28 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-5 pb-3 pt-5">
          <Text className="text-[19px] font-bold text-[#202824]">
            {displayDate(selectedDate)}
          </Text>
          <Text className="mt-1 text-[13px] text-[#717873]">
            Lịch ăn uống và vận động trong ngày
          </Text>
        </View>
        <Pressable
          onPress={generatePreview}
          disabled={generating}
          className="mx-5 mb-4 flex-row items-center justify-center gap-2 rounded-xl bg-[#226B4D] py-3 active:opacity-80 disabled:opacity-60"
        >
          <CalendarDays size={17} color="white" />
          <Text className="text-[14px] font-bold text-white">
            {generating ? 'Đang tạo kế hoạch…' : 'Tạo kế hoạch mới với AI'}
          </Text>
        </Pressable>
        {preview ? (
          <Pressable
            onPress={() => setPreviewOpen(true)}
            className="mx-5 mb-5 rounded-xl border border-[#DCE8DF] bg-white p-4 active:opacity-80"
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <Text className="text-[17px] font-bold text-[#24312B]">Xem trước kế hoạch</Text>
                <Text className="mt-1 text-[13px] leading-5 text-[#717873]">{preview.goal_summary}</Text>
              </View>
              <Text className="font-semibold text-[#226B4D]">Chi tiết</Text>
            </View>
            <Text className="mt-3 text-[13px] font-semibold text-[#52605A]">{preview.days.length} ngày · Bấm để xem từng thành phần</Text>
          </Pressable>
        ) : null}
        {preview ? (
          <View className="hidden mx-5 mb-5 rounded-xl border border-[#DCE8DF] bg-white p-4">
            <View className="flex-row items-start justify-between">
              <View className="flex-1">
                <Text className="text-[17px] font-bold text-[#24312B]">
                  Xem trước kế hoạch
                </Text>
                <Text className="mt-1 text-[13px] leading-5 text-[#717873]">
                  {preview.goal_summary}
                </Text>
              </View>
              <Pressable onPress={() => setPreview(null)} className="px-2 py-1">
                <Text className="font-semibold text-[#717873]">Hủy</Text>
              </Pressable>
            </View>
            <View className="mt-3 gap-2">
              {preview.days.slice(0, 7).map(day => (
                <View
                  key={`${day.day}-${day.date}`}
                  className="border-t border-[#EEF1EE] pt-3"
                >
                  <Text className="text-[14px] font-bold text-[#24312B]">
                    Ngày {day.day}
                    {day.date ? ` · ${day.date}` : ''}
                  </Text>
                  <Text
                    className="mt-1 text-[12px] text-[#52605A]"
                    numberOfLines={2}
                  >
                    {day.meals
                      .map(
                        meal =>
                          `${meal.scheduled_time ?? '--:--'} ${
                            meal.suggestion
                          }`,
                      )
                      .join('  •  ')}
                  </Text>
                  {day.workout ? (
                    <Text className="mt-1 text-[12px] text-[#9C2632]">
                      {day.workout.start_time ??
                        day.workout.scheduled_time ??
                        '--:--'}{' '}
                      · {day.workout.activity ?? 'Luyện tập'}
                      {day.workout.end_time ? ` – ${day.workout.end_time}` : ''}
                    </Text>
                  ) : (
                    <Text className="mt-1 text-[12px] text-[#717873]">
                      Ngày hồi phục
                    </Text>
                  )}
                </View>
              ))}
            </View>
            <Pressable
              onPress={applyPreview}
              disabled={applying}
              className="mt-4 items-center rounded-xl bg-[#226B4D] py-3 active:opacity-80 disabled:opacity-60"
            >
              <Text className="text-[14px] font-bold text-white">
                {applying ? 'Đang áp dụng…' : 'Áp dụng kế hoạch'}
              </Text>
            </Pressable>
          </View>
        ) : null}
        {loading ? (
          <View className="items-center py-12">
            <ActivityIndicator color={colors.primary} />
            <Text className="mt-3 text-sm text-[#717873]">Đang tải lịch…</Text>
          </View>
        ) : error ? (
          <View className="mx-5 rounded-xl bg-[#FFF7F4] px-4 py-4">
            <Text className="text-sm text-[#9A3412]">{error}</Text>
          </View>
        ) : entries.length ? (
          <View className="px-5">
            {entries.map((entry, index) => {
              const workout = entry.type === 'WORKOUT';
              return (
                <View
                  key={`${entry.type}-${entry.key}-${index}`}
                  className="mb-3 flex-row"
                >
                  <View className="w-[62px] pt-3">
                    <Text className="text-[13px] font-semibold text-[#52605A]">
                      {entry.start_time}
                    </Text>
                  </View>
                  <View className="mr-3 w-px bg-[#E2E8E3]">
                    <View
                      className={`-ml-[4px] mt-4 h-2 w-2 rounded-full ${
                        workout ? 'bg-[#B4232D]' : 'bg-[#E2A62B]'
                      }`}
                    />
                  </View>
                  <Pressable
                    onPress={() => openEntry(entry)}
                    className={`flex-1 border px-4 py-3 ${
                      workout
                        ? 'border-[#E8B8C0] bg-[#FFF2F4]'
                        : 'border-[#F0D9A4] bg-[#FFF8E9]'
                    } rounded-xl active:opacity-80`}
                  >
                    <View className="flex-row items-center gap-2">
                      {workout ? (
                        <HeartPulse size={16} color="#B4232D" />
                      ) : (
                        <BookOpen size={16} color="#C58B15" />
                      )}
                      <Text
                        className={`flex-1 text-[15px] font-semibold ${
                          workout ? 'text-[#9C2632]' : 'text-[#8D6816]'
                        }`}
                      >
                        {workout
                          ? 'Luyện tập'
                          : entry.key === 'BREAKFAST'
                          ? 'Bữa sáng'
                          : entry.key === 'LUNCH'
                          ? 'Bữa trưa'
                          : 'Bữa tối'}
                      </Text>
                    </View>
                    <Text className="mt-2 text-[15px] text-[#38433E]">
                      {entry.title}
                    </Text>
                    {entry.end_time !== entry.start_time ? (
                      <Text className="mt-1 text-[12px] text-[#717873]">
                        {entry.start_time} – {entry.end_time}
                      </Text>
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : (
          <View className="mx-5 items-center rounded-xl border border-dashed border-[#D7DED8] bg-white px-6 py-10">
            <CalendarDays size={30} color={colors.primary} />
            <Text className="mt-3 text-center text-[16px] font-semibold text-[#24312B]">
              Chưa có lịch cho ngày này
            </Text>
            <Text className="mt-1 text-center text-[13px] leading-5 text-[#717873]">
              Hãy tạo hoặc xác nhận một kế hoạch để lịch ăn và tập xuất hiện ở
              đây.
            </Text>
          </View>
        )}
      </ScrollView>
      <PlanPreviewModal
        preview={preview}
        visible={previewOpen}
        applying={applying}
        onClose={() => setPreviewOpen(false)}
        onApply={applyPreview}
      />
      <Modal
        visible={detail !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setDetail(null)}
      >
        <Pressable
          className="flex-1 justify-end bg-black/35"
          onPress={() => setDetail(null)}
        >
          <Pressable
            className="rounded-t-[24px] bg-[#F8FAF8] px-5 pb-9 pt-5"
            onPress={event => event.stopPropagation()}
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-[#D6DDD7]" />
            <Text className="text-[20px] font-bold text-[#24312B]">
              {detail?.title}
            </Text>
            <Text
              className={`mt-2 text-[14px] font-semibold ${
                detail?.accent === 'workout'
                  ? 'text-[#9C2632]'
                  : 'text-[#8D6816]'
              }`}
            >
              {detail?.time}
            </Text>
            <Text className="mt-3 text-[15px] leading-6 text-[#52605A]">
              {detail?.description || 'Chưa có thêm thông tin.'}
            </Text>
            <Pressable
              onPress={() => setDetail(null)}
              className="mt-5 items-center rounded-xl bg-[#226B4D] py-3 active:opacity-80"
            >
              <Text className="text-[14px] font-bold text-white">Đóng</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
