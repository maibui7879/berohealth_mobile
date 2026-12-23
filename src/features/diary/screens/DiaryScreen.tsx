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
import Plus from 'lucide-react-native/icons/plus';
import Sparkles from 'lucide-react-native/icons/sparkles';
import UtensilsCrossed from 'lucide-react-native/icons/utensils-crossed';
import { Screen } from '../../../components';
import { useAuth } from '../../../core/auth';
import type {
  DiaryMeal,
  MealType,
} from '../../../core/services/nutrition.service';
import {
  formatWeightKg,
  getWeightOnDate,
  markWeightPromptHandled,
  saveTodayWeight,
} from '../../../core/services/weight.service';
import { TodayWeightCard, WorkoutDiarySection } from '../components';
import { useDiaryDay } from '../hooks/useDiaryDay';
import {
  MEAL_ORDER,
  MEAL_SHORT_LABELS,
  STITCH_COLORS,
  defaultMealTypeForNow,
  findPlanLinkForMeal,
  formatDiaryHeaderDate,
  formatMacroValue,
  formatNumberVN,
  getMealId,
  getMealTitle,
  getMealWeightDisplay,
  shiftIsoDate,
  type NormalizedExerciseTemplate,
  type NormalizedFoodOption,
  type PlanCheckInLink,
} from '../diary-helpers';
import { FoodSearchScreen } from './FoodSearchScreen';
import { FoodPortionScreen } from './FoodPortionScreen';
import { ManualFoodScreen } from './ManualFoodScreen';
import { MealDetailScreen } from './MealDetailScreen';
import { AiMealSuggestScreen } from './AiMealSuggestScreen';
import { WorkoutLibraryScreen } from './WorkoutLibraryScreen';
import { WorkoutTemplateDetailScreen } from './WorkoutTemplateDetailScreen';
import { LogWorkoutScreen } from './LogWorkoutScreen';
import { WeightEntryModal } from '../../weight/components/WeightEntryModal';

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
  | { kind: 'ai'; mealType: MealType; date: string }
  | { kind: 'workoutLibrary'; date: string }
  | {
      kind: 'workoutTemplateDetail';
      template: NormalizedExerciseTemplate;
      date: string;
    }
  | {
      kind: 'logWorkout';
      date: string;
      template?: NormalizedExerciseTemplate | null;
      from: 'main' | 'templateDetail';
    };

export function DiaryScreen({
  initialTab = 'meals',
  openFoodSearch = false,
  openWorkoutLibrary = false,
  onOpenChat,
  onOpenPlan,
  onSubscreenChange,
}: {
  initialTab?: DiaryTab;
  openFoodSearch?: boolean;
  openWorkoutLibrary?: boolean;
  onOpenChat?: () => void;
  onOpenPlan?: (targetDate?: string) => void;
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
    totalWorkoutMinutes,
    adherence,
    workoutStates,
    loading,
    error,
    reload,
    retry,
  } = useDiaryDay();

  const { user, updateUser } = useAuth();
  const [activeSegment, setActiveSegment] = useState<DiaryTab>(initialTab);
  const [route, setRoute] = useState<SubscreenRoute>({ kind: 'main' });
  const [todayWeight, setTodayWeight] = useState<number | null>(null);
  const [todayWeightLoading, setTodayWeightLoading] = useState(true);
  const [weightModalVisible, setWeightModalVisible] = useState(false);

  const loadTodayWeight = useCallback(async () => {
    if (date !== today) return;
    setTodayWeightLoading(true);
    try {
      setTodayWeight(await getWeightOnDate(today));
    } catch {
      // Keep the current display if the measurement history cannot be loaded.
    } finally {
      setTodayWeightLoading(false);
    }
  }, [date, today]);

  useEffect(() => {
    if (date !== today) {
      setTodayWeight(null);
      return;
    }
    loadTodayWeight().catch(() => undefined);
  }, [date, loadTodayWeight, today]);

  const handleRefresh = useCallback(() => {
    reload();
    if (date === today) loadTodayWeight().catch(() => undefined);
  }, [date, loadTodayWeight, reload, today]);

  const handleSaveTodayWeight = useCallback(
    async (weightKg: number) => {
      await saveTodayWeight(weightKg);
      updateUser(current =>
        current
          ? {
              ...current,
              profile: { ...current.profile, current_weight_kg: weightKg },
            }
          : current,
      );
      setTodayWeight(weightKg);
      await markWeightPromptHandled(today, user?.id);
      setWeightModalVisible(false);
    },
    [today, updateUser, user?.id],
  );

  const navigate = useCallback(
    (next: SubscreenRoute) => {
      setRoute(next);
      onSubscreenChange?.(next.kind !== 'main');
    },
    [onSubscreenChange],
  );

  useEffect(() => {
    if (!openFoodSearch || route.kind !== 'main') return;
    navigate({
      kind: 'search',
      mealType: defaultMealTypeForNow(),
      date,
    });
  }, [date, navigate, openFoodSearch, route.kind]);

  useEffect(() => {
    if (!openWorkoutLibrary || route.kind !== 'main') return;
    navigate({ kind: 'workoutLibrary', date });
  }, [date, navigate, openWorkoutLibrary, route.kind]);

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
    if (route.kind === 'workoutTemplateDetail') {
      navigate({ kind: 'workoutLibrary', date: route.date });
      return;
    }
    if (
      route.kind === 'logWorkout' &&
      route.from === 'templateDetail' &&
      route.template
    ) {
      navigate({
        kind: 'workoutTemplateDetail',
        template: route.template,
        date: route.date,
      });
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
    (loggedDate: string, targetSegment?: DiaryTab) => {
      if (targetSegment) setActiveSegment(targetSegment);
      if (loggedDate !== date) {
        setDate(loggedDate);
      } else {
        reload();
      }
      navigate({ kind: 'main' });
    },
    [date, navigate, reload, setDate],
  );

  // N02 - Tìm món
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

  // N03 - Khẩu phần món
  if (route.kind === 'portion') {
    return (
      <FoodPortionScreen
        food={route.food}
        initialDate={route.date}
        initialMealType={route.mealType}
        onBack={handleBack}
        onLogged={loggedDate => handleLogged(loggedDate, 'meals')}
      />
    );
  }

  // N04 - Nhập thủ công
  if (route.kind === 'manual') {
    return (
      <ManualFoodScreen
        initialDate={route.date}
        initialMealType={route.mealType}
        onBack={handleBack}
        onLogged={loggedDate => handleLogged(loggedDate, 'meals')}
      />
    );
  }

  // N05 - Chi tiết bản ghi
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
        onRelogToPlan={planDate => {
          reload();
          navigate({ kind: 'main' });
          onOpenPlan?.(planDate);
        }}
      />
    );
  }

  // N06 - AI gợi ý bữa ăn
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

  // T02 - Thư viện bài tập
  if (route.kind === 'workoutLibrary') {
    return (
      <WorkoutLibraryScreen
        onBack={() => navigate({ kind: 'main' })}
        onSelectTemplate={template =>
          navigate({
            kind: 'workoutTemplateDetail',
            template,
            date: route.date,
          })
        }
      />
    );
  }

  // T03 - Chi tiết bài mẫu
  if (route.kind === 'workoutTemplateDetail') {
    return (
      <WorkoutTemplateDetailScreen
        template={route.template}
        onBack={handleBack}
        onLogWorkout={resolvedTemplate =>
          navigate({
            kind: 'logWorkout',
            date: route.date,
            template: resolvedTemplate,
            from: 'templateDetail',
          })
        }
      />
    );
  }

  // T04 - Ghi buổi tập tự do
  if (route.kind === 'logWorkout') {
    return (
      <LogWorkoutScreen
        initialDate={route.date}
        template={route.template}
        backLabel={
          route.from === 'templateDetail'
            ? 'Quay lại Chi tiết bài mẫu'
            : 'Quay lại Nhật ký tập'
        }
        onBack={handleBack}
        onLogged={loggedDate => handleLogged(loggedDate, 'workouts')}
      />
    );
  }

  const remainingKcal =
    dailyKcalTarget !== null ? dailyKcalTarget - totalKcal : null;
  const isOverTarget = remainingKcal !== null && remainingKcal < 0;
  const progressPct =
    dailyKcalTarget && dailyKcalTarget > 0
      ? Math.min(
          100,
          Math.max(0, Math.round((totalKcal / dailyKcalTarget) * 100)),
        )
      : 0;
  const hasAnyDayData = allMeals.length > 0 || workouts.length > 0;

  return (
    <Screen
      edges={['top']}
      style={{ backgroundColor: STITCH_COLORS.background }}
    >
      {/* Header chuẩn màn gốc (N01 & T01) */}
      <View className="flex-row items-center justify-between gap-ui-sm border-b border-[#E3E7E3] bg-[#F8FAF8] px-ui-md pb-ui-sm pt-ui-md">
        <Text
          accessibilityRole="header"
          className="text-ui-headlineLg text-[#24312B]"
        >
          Nhật ký
        </Text>
        {onOpenChat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở AI Chat"
            onPress={onOpenChat}
            className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs rounded-ui-round bg-[#EEF6F0] px-ui-md py-ui-sm active:opacity-80"
          >
            <Sparkles size={16} color={STITCH_COLORS.primary} />
            <Text className="text-ui-labelSm text-[#226B4D]">AI Chat</Text>
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="p-ui-md pb-7 gap-ui-md"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading && hasAnyDayData}
            onRefresh={handleRefresh}
            tintColor={STITCH_COLORS.primary}
          />
        }
      >
        {/* Thanh chọn ngày */}
        <View className="flex-row items-center justify-between gap-ui-xs rounded-ui-lg border border-[#E3E7E3] bg-white px-ui-sm py-ui-xs">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ngày trước"
            onPress={() => setDate(prev => shiftIsoDate(prev, -1))}
            className="h-ui-minTouchTarget w-ui-minTouchTarget shrink-0 items-center justify-center rounded-ui-sm active:bg-[#EEF6F0]"
          >
            <ChevronLeft size={20} color={STITCH_COLORS.text} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chọn ngày hôm nay"
            onPress={() => {
              if (date !== today) setDate(today);
            }}
            className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs px-ui-sm"
          >
            <Calendar size={16} color={STITCH_COLORS.primary} />
            <Text className="text-ui-titleMd text-[#24312B]">
              {formatDiaryHeaderDate(date, today)}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Ngày sau"
            onPress={() => setDate(prev => shiftIsoDate(prev, 1))}
            className="h-ui-minTouchTarget w-ui-minTouchTarget shrink-0 items-center justify-center rounded-ui-sm active:bg-[#EEF6F0]"
          >
            <ChevronRight size={20} color={STITCH_COLORS.text} />
          </Pressable>
        </View>

        {/* Hai mục Bữa ăn (N01) / Tập luyện (T01) */}
        <View className="flex-row gap-ui-xs rounded-ui-md border border-[#E3E7E3] bg-white p-ui-xs">
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeSegment === 'meals' }}
            onPress={() => setActiveSegment('meals')}
            className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
              activeSegment === 'meals' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-ui-labelSm ${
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
            className={`min-h-ui-minTouchTarget flex-1 items-center justify-center rounded-ui-sm px-ui-sm ${
              activeSegment === 'workouts' ? 'bg-[#226B4D]' : 'bg-white'
            }`}
          >
            <Text
              className={`text-ui-labelSm ${
                activeSegment === 'workouts' ? 'text-white' : 'text-[#667085]'
              }`}
            >
              Tập luyện
            </Text>
          </Pressable>
        </View>

        {date === today ? (
          <TodayWeightCard
            loading={todayWeightLoading}
            onEdit={() => setWeightModalVisible(true)}
            weightKg={todayWeight}
          />
        ) : null}

        {activeSegment === 'meals' ? (
          <>
            {/* N01: Thẻ tổng đã ăn, macro & mục tiêu hồ sơ */}
            <View className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
              <View className="flex-row items-center justify-between gap-ui-sm">
                <View className="flex-1">
                  <Text className="text-ui-titleMd text-[#24312B]">
                    Tổng đã ăn thực tế
                  </Text>
                  <Text className="text-ui-bodySm text-[#667085]">
                    {dailyKcalTarget !== null
                      ? `Theo mục tiêu hồ sơ: ${formatNumberVN(
                          dailyKcalTarget,
                        )} kcal`
                      : 'Chưa thiết lập mục tiêu calo trong hồ sơ'}
                  </Text>
                </View>
                {remainingKcal !== null ? (
                  <View
                    className={`shrink-0 rounded-ui-round px-ui-sm py-ui-xs ${
                      isOverTarget ? 'bg-[#FDECEC]' : 'bg-[#EEF6F0]'
                    }`}
                  >
                    <Text
                      className={`text-ui-labelSm ${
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

              <View className="gap-ui-xs">
                <View className="flex-row items-baseline">
                  <Text className="text-ui-displayLgMobile text-[#24312B]">
                    {formatNumberVN(totalKcal)}
                  </Text>
                  <Text className="text-ui-bodyMd text-[#667085]">
                    {dailyKcalTarget !== null
                      ? ` / ${formatNumberVN(dailyKcalTarget)} kcal`
                      : ' kcal'}
                  </Text>
                </View>
                <View className="h-[10px] w-full overflow-hidden rounded-ui-round bg-[#DCE5F5]">
                  <View
                    style={{
                      width: `${progressPct}%`,
                      backgroundColor: isOverTarget
                        ? STITCH_COLORS.danger
                        : STITCH_COLORS.primary,
                    }}
                    className="h-full rounded-ui-round"
                  />
                </View>
              </View>

              <View className="flex-row gap-ui-sm border-t border-[#E3E7E3] pt-ui-sm">
                <View className="flex-1">
                  <Text className="text-ui-labelSm text-[#667085]">Đạm</Text>
                  <Text className="text-ui-titleMd text-[#24312B]">
                    {macros.hasAnyMacro ? formatMacroValue(macros.protein) : '—'}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-ui-labelSm text-[#667085]">
                    Tinh bột
                  </Text>
                  <Text className="text-ui-titleMd text-[#24312B]">
                    {macros.hasAnyMacro ? formatMacroValue(macros.carbs) : '—'}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-ui-labelSm text-[#667085]">
                    Chất béo
                  </Text>
                  <Text className="text-ui-titleMd text-[#24312B]">
                    {macros.hasAnyMacro ? formatMacroValue(macros.fat) : '—'}
                  </Text>
                </View>
              </View>
            </View>

            {loading ? (
              <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
                <ActivityIndicator color={STITCH_COLORS.primary} />
                <Text className="text-ui-bodyMd text-[#667085]">
                  Đang tải nhật ký...
                </Text>
              </View>
            ) : error ? (
              <View className="gap-ui-sm rounded-ui-lg border border-[#B42318]/25 bg-[#FDECEC] p-ui-md">
                <View className="flex-row items-center gap-ui-sm">
                  <AlertTriangle size={20} color={STITCH_COLORS.danger} />
                  <Text className="flex-1 text-ui-titleMd text-[#B42318]">
                    Không tải được nhật ký
                  </Text>
                </View>
                <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={retry}
                  className="mt-ui-xs min-h-ui-minTouchTarget self-start justify-center rounded-ui-md border border-[#B42318]/30 bg-white px-ui-md active:opacity-80"
                >
                  <Text className="text-ui-labelSm text-[#B42318]">
                    Thử lại
                  </Text>
                </Pressable>
              </View>
            ) : allMeals.length === 0 ? (
              <View className="items-center gap-ui-md rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
                <View className="h-14 w-14 items-center justify-center rounded-ui-round bg-[#EEF6F0]">
                  <UtensilsCrossed size={28} color={STITCH_COLORS.primary} />
                </View>
                <View className="items-center gap-ui-xs">
                  <Text className="text-center text-ui-headlineMd text-[#24312B]">
                    Ngày này chưa ghi món nào
                  </Text>
                  <Text className="text-center text-ui-bodyMd text-[#667085]">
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
                  className="min-h-ui-minTouchTarget w-full flex-row items-center justify-center gap-ui-xs rounded-ui-md bg-[#226B4D] px-ui-md py-ui-sm active:bg-[#18573D]"
                >
                  <Plus size={16} color={STITCH_COLORS.onPrimary} />
                  <Text className="text-ui-labelLg text-white">
                    Thêm món đầu tiên
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View className="gap-ui-sm">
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
                      className="gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md"
                    >
                      <View className="flex-row items-center justify-between gap-ui-sm">
                        <View className="flex-1">
                          <Text className="text-ui-titleMd text-[#24312B]">
                            {MEAL_SHORT_LABELS[type]}
                          </Text>
                          <Text className="text-ui-bodySm text-[#667085]">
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
                          className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs rounded-ui-md bg-[#EEF6F0] px-ui-sm active:opacity-80"
                        >
                          <Plus size={16} color={STITCH_COLORS.primary} />
                          <Text className="text-ui-labelSm text-[#226B4D]">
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
                            className="gap-ui-xs border-t border-[#E3E7E3] pt-ui-sm"
                          >
                            <Pressable
                              accessibilityRole="button"
                              accessibilityLabel={`Xem chi tiết ${getMealTitle(
                                meal,
                              )}`}
                              onPress={() =>
                                navigate({
                                  kind: 'detail',
                                  meal,
                                  planLink,
                                  date,
                                })
                              }
                              className="-mx-ui-xs flex-row items-start justify-between gap-ui-sm rounded-ui-sm p-ui-xs active:bg-[#F8FAF8]"
                            >
                              <View className="flex-1 gap-ui-xs">
                                <Text className="text-ui-bodyMd font-medium text-[#24312B]">
                                  {getMealTitle(meal)}
                                </Text>
                                <Text className="text-ui-bodySm text-[#667085]">
                                  {getMealWeightDisplay(meal)} ·{' '}
                                  {formatNumberVN(mealKcal)} kcal
                                </Text>
                              </View>
                              <View className="mt-ui-xs shrink-0">
                                <ChevronRight
                                  size={16}
                                  color={STITCH_COLORS.mutedText}
                                />
                              </View>
                            </Pressable>

                            {planLink ? (
                              <View className="flex-row items-center justify-between gap-ui-sm">
                                <View className="flex-row items-center gap-ui-xs rounded-ui-round bg-[#EEF6F0] px-ui-sm py-ui-xs">
                                  <CalendarCheck
                                    size={14}
                                    color={STITCH_COLORS.primary}
                                  />
                                  <Text className="text-ui-labelSm text-[#226B4D]">
                                    Từ lịch trình
                                  </Text>
                                </View>
                                {onOpenPlan ? (
                                  <Pressable
                                    accessibilityRole="button"
                                    accessibilityLabel="Mở bữa kế hoạch"
                                    onPress={() =>
                                      onOpenPlan(planLink.date || date)
                                    }
                                    className="min-h-ui-minTouchTarget flex-row items-center gap-ui-xs px-ui-xs active:opacity-70"
                                  >
                                    <Text className="text-ui-labelSm text-[#226B4D]">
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
            )}
          </>
        ) : (
          /* T01: Nhật ký tập luyện */
          <>
            <WorkoutDiarySection
              date={date}
              today={today}
              workouts={workouts}
              workoutStates={workoutStates}
              totalWorkoutMinutes={totalWorkoutMinutes}
              totalBurnedKcal={totalBurnedKcal}
              loading={loading}
              error={error}
              onOpenLogWorkout={() =>
                navigate({ kind: 'logWorkout', date, from: 'main' })
              }
              onOpenLibrary={() =>
                navigate({ kind: 'workoutLibrary', date })
              }
              onOpenPlan={onOpenPlan}
              onWorkoutDeleted={reload}
            />

            {loading ? (
              <View className="items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-lg">
                <ActivityIndicator color={STITCH_COLORS.primary} />
                <Text className="text-ui-bodyMd text-[#667085]">
                  Đang tải nhật ký tập...
                </Text>
              </View>
            ) : error ? (
              <View className="gap-ui-sm rounded-ui-lg border border-[#B42318]/25 bg-[#FDECEC] p-ui-md">
                <View className="flex-row items-center gap-ui-sm">
                  <AlertTriangle size={20} color={STITCH_COLORS.danger} />
                  <Text className="flex-1 text-ui-titleMd text-[#B42318]">
                    Không tải được nhật ký tập
                  </Text>
                </View>
                <Text className="text-ui-bodySm text-[#B42318]">{error}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={retry}
                  className="mt-ui-xs min-h-ui-minTouchTarget self-start justify-center rounded-ui-md border border-[#B42318]/30 bg-white px-ui-md active:opacity-80"
                >
                  <Text className="text-ui-labelSm text-[#B42318]">
                    Thử lại
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
      <WeightEntryModal
        description="Ghi lại hoặc chỉnh sửa cân nặng của riêng ngày hôm nay."
        dismissLabel="Hủy"
        helperText={
          todayWeight !== null
            ? 'Cập nhật lại cân nặng đã ghi hôm nay.'
            : user?.profile?.current_weight_kg
            ? `Lần gần nhất: ${formatWeightKg(
                user.profile.current_weight_kg,
              )} kg`
            : 'Nhập cân nặng để bắt đầu theo dõi tiến độ.'
        }
        initialValue={todayWeight !== null ? String(todayWeight) : ''}
        onRequestClose={() => setWeightModalVisible(false)}
        onSave={handleSaveTodayWeight}
        title="Cân nặng hôm nay"
        visible={weightModalVisible}
      />
    </Screen>
  );
}
