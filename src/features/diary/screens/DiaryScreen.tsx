import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import AlertTriangle from 'lucide-react-native/icons/triangle-alert';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import Calendar from 'lucide-react-native/icons/calendar';
import CalendarCheck from 'lucide-react-native/icons/calendar-check';
import Dumbbell from 'lucide-react-native/icons/dumbbell';
import Plus from 'lucide-react-native/icons/plus';
import Sparkles from 'lucide-react-native/icons/sparkles';
import UtensilsCrossed from 'lucide-react-native/icons/utensils-crossed';
import { Screen } from '../../../components';
import type {
  DiaryMeal,
  MealType,
} from '../../../core/services/nutrition.service';
import { useDiaryDay } from '../hooks/useDiaryDay';
import {
  MEAL_ORDER,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  WORKOUT_LABELS,
  defaultMealTypeForNow,
  findPlanLinkForMeal,
  formatDiaryHeaderDate,
  formatMacroValue,
  formatNumberVN,
  getMealId,
  getMealTitle,
  getMealWeightDisplay,
  shiftIsoDate,
  type NormalizedFoodOption,
  type PlanCheckInLink,
} from '../diary-helpers';
import { FoodSearchScreen } from './FoodSearchScreen';
import { FoodPortionScreen } from './FoodPortionScreen';
import { ManualFoodScreen } from './ManualFoodScreen';
import { MealDetailScreen } from './MealDetailScreen';
import { AiMealSuggestScreen } from './AiMealSuggestScreen';

type DiaryTab = 'meals' | 'workouts';

type SubscreenRoute =
  | { kind: 'main' }
  | { kind: 'search'; mealType: MealType; date: string }
  | {
      kind: 'portion';
      food: NormalizedFoodOption;
      mealType: MealType;
      date: string;
      from: 'search' | 'ai';
    }
  | { kind: 'manual'; mealType: MealType; date: string }
  | {
      kind: 'detail';
      meal: DiaryMeal;
      planLink: PlanCheckInLink | null;
      date: string;
    }
  | { kind: 'ai'; mealType: MealType; date: string };

export function DiaryScreen({
  onOpenChat,
  onOpenPlan,
  onSubscreenChange,
}: {
  onOpenChat?: () => void;
  onOpenPlan?: () => void;
  onSubscreenChange?: (open: boolean) => void;
}) {
  const {
    today,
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
  } = useDiaryDay();

  const [activeSegment, setActiveSegment] = useState<DiaryTab>('meals');
  const [route, setRoute] = useState<SubscreenRoute>({ kind: 'main' });

  const navigate = useCallback(
    (next: SubscreenRoute) => {
      setRoute(next);
      onSubscreenChange?.(next.kind !== 'main');
    },
    [onSubscreenChange],
  );

  const handleBack = useCallback(() => {
    if (route.kind === 'portion') {
      if (route.from === 'ai') {
        navigate({ kind: 'ai', mealType: route.mealType, date: route.date });
      } else {
        navigate({ kind: 'search', mealType: route.mealType, date: route.date });
      }
      return;
    }
    if (route.kind === 'manual' || route.kind === 'ai') {
      navigate({ kind: 'search', mealType: route.mealType, date: route.date });
      return;
    }
    navigate({ kind: 'main' });
  }, [navigate, route]);

  useEffect(() => {
    if (route.kind === 'main') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => sub.remove();
  }, [route.kind, handleBack]);

  useEffect(
    () => () => {
      onSubscreenChange?.(false);
    },
    [onSubscreenChange],
  );

  const handleLogged = useCallback(
    (loggedDate: string) => {
      if (loggedDate !== date) {
        setDate(loggedDate);
      } else {
        reload();
      }
      navigate({ kind: 'main' });
    },
    [date, navigate, reload, setDate],
  );

  // Render N02 - Tìm món
  if (route.kind === 'search') {
    return (
      <FoodSearchScreen
        date={route.date}
        mealType={route.mealType}
        onBack={() => navigate({ kind: 'main' })}
        onSelectFood={food =>
          navigate({
            kind: 'portion',
            food,
            mealType: route.mealType,
            date: route.date,
            from: 'search',
          })
        }
        onOpenManual={() =>
          navigate({
            kind: 'manual',
            mealType: route.mealType,
            date: route.date,
          })
        }
        onOpenAiSuggest={() =>
          navigate({
            kind: 'ai',
            mealType: route.mealType,
            date: route.date,
          })
        }
      />
    );
  }

  // Render N03 - Khẩu phần món
  if (route.kind === 'portion') {
    return (
      <FoodPortionScreen
        food={route.food}
        initialDate={route.date}
        initialMealType={route.mealType}
        onBack={handleBack}
        onLogged={handleLogged}
      />
    );
  }

  // Render N04 - Nhập thủ công
  if (route.kind === 'manual') {
    return (
      <ManualFoodScreen
        initialDate={route.date}
        initialMealType={route.mealType}
        onBack={handleBack}
        onLogged={handleLogged}
      />
    );
  }

  // Render N05 - Chi tiết bản ghi
  if (route.kind === 'detail') {
    return (
      <MealDetailScreen
        date={route.date}
        meal={route.meal}
        planLink={route.planLink}
        onBack={() => navigate({ kind: 'main' })}
        onUpdated={() => {
          reload();
          navigate({ kind: 'main' });
        }}
        onDeleted={() => {
          reload();
          navigate({ kind: 'main' });
        }}
        onRelogToPlan={() => {
          reload();
          navigate({ kind: 'main' });
          onOpenPlan?.();
        }}
      />
    );
  }

  // Render N06 - AI gợi ý bữa ăn
  if (route.kind === 'ai') {
    return (
      <AiMealSuggestScreen
        initialDate={route.date}
        mealType={route.mealType}
        onBack={handleBack}
        onSelectSuggestion={(food, selectedMealType, selectedDate) =>
          navigate({
            kind: 'portion',
            food,
            mealType: selectedMealType,
            date: selectedDate,
            from: 'ai',
          })
        }
      />
    );
  }

  // Render N01 - Nhật ký ăn uống
  const remainingKcal =
    dailyKcalTarget !== null ? dailyKcalTarget - totalKcal : null;
  const isOverTarget = remainingKcal !== null && remainingKcal < 0;
  const progressPct =
    dailyKcalTarget && dailyKcalTarget > 0
      ? Math.min(100, Math.max(0, Math.round((totalKcal / dailyKcalTarget) * 100)))
      : 0;

  return (
    <Screen
      edges={['top']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header chuẩn màn gốc */}
      <View className="flex-row items-center justify-between gap-2 border-b border-[#E3E7E3] bg-[#F8FAF8] px-4 pb-2 pt-4">
        <Text
          accessibilityRole="header"
          className="text-[22px] font-bold leading-[28px] tracking-[-0.2px] text-[#24312B]"
        >
          Nhật ký
        </Text>
        {onOpenChat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở AI Chat"
            onPress={onOpenChat}
            className="min-h-[44px] flex-row items-center gap-1 rounded-full bg-[#EEF6F0] px-4 py-2 active:opacity-80"
          >
            <Sparkles size={16} color={STITCH_COLORS.primary} />
            <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
              AI Chat
            </Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-4 pb-7 gap-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && allMeals.length > 0}
            onRefresh={reload}
            tintColor={STITCH_COLORS.primary}
          />
        }
      >
        {/* Thanh chọn ngày */}
        <View className="flex-row items-center justify-between gap-1 rounded-[18px] border border-[#E3E7E3] bg-white px-2 py-1">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ngày trước"
            onPress={() => setDate(prev => shiftIsoDate(prev, -1))}
            className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[8px] active:bg-[#EEF6F0]"
          >
            <ChevronLeft size={20} color={STITCH_COLORS.text} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chọn ngày hôm nay"
            onPress={() => {
              if (date !== today) setDate(today);
            }}
            className="min-h-[44px] flex-row items-center gap-1 px-2"
          >
            <Calendar size={16} color={STITCH_COLORS.primary} />
            <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
              {formatDiaryHeaderDate(date, today)}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ngày sau"
            onPress={() => setDate(prev => shiftIsoDate(prev, 1))}
            className="h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[8px] active:bg-[#EEF6F0]"
          >
            <ChevronRight size={20} color={STITCH_COLORS.text} />
          </Pressable>
        </View>

        {/* Hai mục Bữa ăn / Tập luyện */}
        <View className="flex-row gap-1 rounded-[14px] border border-[#E3E7E3] bg-white p-1">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeSegment === 'meals' }}
            onPress={() => setActiveSegment('meals')}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
              activeSegment === 'meals' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-[12px] font-medium leading-[16px] ${
                activeSegment === 'meals' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Bữa ăn
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeSegment === 'workouts' }}
            onPress={() => setActiveSegment('workouts')}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-[8px] px-2 ${
              activeSegment === 'workouts' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-[12px] font-medium leading-[16px] ${
                activeSegment === 'workouts' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Tập luyện
            </Text>
          </Pressable>
        </View>

        {/* Thẻ tổng đã ăn, macro & mục tiêu hồ sơ */}
        <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
          <View className="flex-row items-center justify-between gap-2">
            <View className="flex-1">
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                Tổng đã ăn thực tế
              </Text>
              <Text className="text-[13px] leading-[18px] text-[#667085]">
                {dailyKcalTarget !== null
                  ? `Theo mục tiêu hồ sơ: ${formatNumberVN(dailyKcalTarget)} kcal`
                  : 'Chưa thiết lập mục tiêu calo trong hồ sơ'}
              </Text>
            </View>
            {remainingKcal !== null ? (
              <View
                className={`shrink-0 rounded-full px-2 py-1 ${
                  isOverTarget ? 'bg-[#FDECEC]' : 'bg-[#EEF6F0]'
                }`}
              >
                <Text
                  className={`text-[12px] font-medium leading-[16px] ${
                    isOverTarget ? 'text-[#B42318]' : 'text-[#226B4D]'
                  }`}
                >
                  {isOverTarget
                    ? `Vượt ${formatNumberVN(Math.abs(remainingKcal))} kcal`
                    : `Còn ${formatNumberVN(remainingKcal)} kcal`}
                </Text>
              </View>
            ) : null}
          </View>

          <View className="gap-1">
            <View className="flex-row items-baseline">
              <Text className="text-[28px] font-bold leading-[34px] tracking-[-0.25px] text-[#24312B]">
                {formatNumberVN(totalKcal)}
              </Text>
              <Text className="text-[14px] font-normal leading-[20px] text-[#667085]">
                {dailyKcalTarget !== null
                  ? ` / ${formatNumberVN(dailyKcalTarget)} kcal`
                  : ' kcal'}
              </Text>
            </View>
            <View className="h-[10px] w-full overflow-hidden rounded-full bg-[#DCE5F5]">
              <View
                style={{
                  width: `${progressPct}%`,
                  backgroundColor: isOverTarget
                    ? STITCH_COLORS.danger
                    : STITCH_COLORS.primary,
                }}
                className="h-full rounded-full"
              />
            </View>
          </View>

          <View className="flex-row gap-2 border-t border-[#E3E7E3] pt-2">
            <View className="flex-1">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Đạm
              </Text>
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                {macros.hasAnyMacro ? formatMacroValue(macros.protein) : '—'}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Tinh bột
              </Text>
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                {macros.hasAnyMacro ? formatMacroValue(macros.carbs) : '—'}
              </Text>
            </View>
            <View className="flex-1">
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                Chất béo
              </Text>
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                {macros.hasAnyMacro ? formatMacroValue(macros.fat) : '—'}
              </Text>
            </View>
          </View>
        </View>

        {/* Nội dung theo tab Bữa ăn / Tập luyện */}
        {loading ? (
          <View className="items-center gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
            <ActivityIndicator color={STITCH_COLORS.primary} />
            <Text className="text-[14px] leading-[20px] text-[#667085]">
              Đang tải nhật ký...
            </Text>
          </View>
        ) : error ? (
          <View className="gap-2 rounded-[18px] border border-[#B42318]/25 bg-[#FDECEC] p-4">
            <View className="flex-row items-center gap-2">
              <AlertTriangle size={20} color={STITCH_COLORS.danger} />
              <Text className="flex-1 text-[16px] font-semibold leading-[22px] text-[#B42318]">
                Không tải được nhật ký
              </Text>
            </View>
            <Text className="text-[13px] leading-[18px] text-[#B42318]">
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={reload}
              className="mt-1 min-h-[44px] self-start justify-center rounded-[14px] border border-[#B42318]/30 bg-white px-4 active:opacity-80"
            >
              <Text className="text-[12px] font-medium text-[#B42318]">
                Thử lại
              </Text>
            </Pressable>
          </View>
        ) : activeSegment === 'meals' ? (
          allMeals.length === 0 ? (
            /* Trạng thái ngày chưa ghi gì */
            <View className="items-center gap-4 rounded-[18px] border border-[#E3E7E3] bg-white p-6">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-[#EEF6F0]">
                <UtensilsCrossed size={28} color={STITCH_COLORS.primary} />
              </View>
              <View className="items-center gap-1">
                <Text className="text-center text-[18px] font-semibold leading-[24px] text-[#24312B]">
                  Ngày này chưa ghi món nào
                </Text>
                <Text className="text-center text-[14px] leading-[20px] text-[#667085]">
                  Bạn có thể ghi nhận bữa ăn tự do bất kỳ lúc nào mà không cần
                  tạo kế hoạch trước.
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Thêm món đầu tiên"
                onPress={() =>
                  navigate({
                    kind: 'search',
                    mealType: defaultMealTypeForNow(),
                    date,
                  })
                }
                className="min-h-[44px] w-full flex-row items-center justify-center gap-1 rounded-[14px] bg-[#226B4D] px-4 py-2 active:bg-[#18573D]"
              >
                <Plus size={16} color={STITCH_COLORS.onPrimary} />
                <Text className="text-[15px] font-semibold leading-[20px] text-white">
                  Thêm món đầu tiên
                </Text>
              </Pressable>
            </View>
          ) : (
            /* Danh sách 6 nhóm bữa ăn */
            <View className="gap-2">
              {MEAL_ORDER.map(type => {
                const groupMeals = mealsByType[type];
                const groupKcal = Math.round(
                  groupMeals.reduce(
                    (sum, meal) => sum + Number(meal.meal_kcal ?? 0),
                    0,
                  ),
                );
                const hasMeals = groupMeals.length > 0;

                return (
                  <View
                    key={type}
                    className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4"
                  >
                    <View className="flex-row items-center justify-between gap-2">
                      <View className="flex-1">
                        <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                          {MEAL_SHORT_LABELS[type]}
                        </Text>
                        <Text className="text-[13px] leading-[18px] text-[#667085]">
                          {hasMeals
                            ? `${formatNumberVN(groupKcal)} kcal đã ghi`
                            : 'Chưa ghi món nào'}
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Thêm món vào bữa ${MEAL_SHORT_LABELS[type]}`}
                        onPress={() =>
                          navigate({
                            kind: 'search',
                            mealType: type,
                            date,
                          })
                        }
                        className="min-h-[44px] flex-row items-center gap-1 rounded-[14px] bg-[#EEF6F0] px-2 active:opacity-80"
                      >
                        <Plus size={16} color={STITCH_COLORS.primary} />
                        <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                          Thêm món
                        </Text>
                      </Pressable>
                    </View>

                    {groupMeals.map((meal, index) => {
                      const planLink = findPlanLinkForMeal(meal, adherence);
                      const mealKcal = Math.round(meal.meal_kcal ?? 0);
                      return (
                        <View
                          key={`${getMealId(meal) || type}-${index}`}
                          className="gap-1 border-t border-[#E3E7E3] pt-2"
                        >
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel={`Xem chi tiết ${getMealTitle(meal)}`}
                            onPress={() =>
                              navigate({
                                kind: 'detail',
                                meal,
                                planLink,
                                date,
                              })
                            }
                            className="-mx-1 flex-row items-start justify-between gap-2 rounded-[8px] p-1 active:bg-[#F8FAF8]"
                          >
                            <View className="flex-1 gap-1">
                              <Text className="text-[14px] font-medium leading-[20px] text-[#24312B]">
                                {getMealTitle(meal)}
                              </Text>
                              <Text className="text-[13px] leading-[18px] text-[#667085]">
                                {getMealWeightDisplay(meal)} ·{' '}
                                {formatNumberVN(mealKcal)} kcal
                              </Text>
                            </View>
                            <View className="mt-1 shrink-0">
                              <ChevronRight
                                size={16}
                                color={STITCH_COLORS.mutedText}
                              />
                            </View>
                          </Pressable>

                          {planLink ? (
                            <View className="flex-row items-center justify-between gap-2">
                              <View className="flex-row items-center gap-1 rounded-full bg-[#EEF6F0] px-2 py-1">
                                <CalendarCheck
                                  size={14}
                                  color={STITCH_COLORS.primary}
                                />
                                <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                                  Từ lịch trình
                                </Text>
                              </View>
                              {onOpenPlan ? (
                                <Pressable
                                  accessibilityRole="button"
                                  accessibilityLabel="Mở bữa kế hoạch"
                                  onPress={onOpenPlan}
                                  className="min-h-[44px] flex-row items-center gap-1 px-1 active:opacity-70"
                                >
                                  <Text className="text-[12px] font-medium leading-[16px] text-[#226B4D]">
                                    Mở bữa kế hoạch
                                  </Text>
                                  <ArrowUpRight
                                    size={14}
                                    color={STITCH_COLORS.primary}
                                  />
                                </Pressable>
                              ) : null}
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                );
              })}
            </View>
          )
        ) : (
          /* Mục Tập luyện */
          <View className="gap-2 rounded-[18px] border border-[#E3E7E3] bg-white p-4">
            <View className="flex-row items-center justify-between gap-2">
              <Text className="text-[16px] font-semibold leading-[22px] text-[#24312B]">
                Buổi tập đã ghi nhận
              </Text>
              <Text className="text-[12px] font-medium leading-[16px] text-[#667085]">
                {formatNumberVN(totalBurnedKcal)} kcal tiêu hao
              </Text>
            </View>

            {workouts.length === 0 ? (
              <Text className="text-[13px] leading-[18px] text-[#667085]">
                Chưa có buổi tập nào được xác nhận hôm nay. Bạn có thể ghi nhận
                từ Lịch trình hoặc thêm buổi tập tự do.
              </Text>
            ) : (
              workouts.map(workout => (
                <View
                  key={workout.id}
                  className="flex-row items-center justify-between gap-2 border-t border-[#E3E7E3] pt-2"
                >
                  <View className="flex-row items-center gap-2">
                    <View className="h-10 w-10 items-center justify-center rounded-[14px] bg-[#EEF6F0]">
                      <Dumbbell size={18} color={STITCH_COLORS.primary} />
                    </View>
                    <View>
                      <Text className="text-[14px] font-medium leading-[20px] text-[#24312B]">
                        {WORKOUT_LABELS[workout.activity_type] ??
                          workout.activity_type}
                      </Text>
                      <Text className="text-[13px] leading-[18px] text-[#667085]">
                        {workout.duration_minutes} phút
                      </Text>
                    </View>
                  </View>
                  <Text className="text-[13px] font-semibold text-[#226B4D]">
                    {formatNumberVN(workout.burned_kcal)} kcal
                  </Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}
