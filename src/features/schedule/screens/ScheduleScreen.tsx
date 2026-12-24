import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { BarChart3, CalendarDays, ChevronRight } from 'lucide-react-native';
import History from 'lucide-react-native/icons/history';
import Sparkles from 'lucide-react-native/icons/sparkles';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import {
  Alert,
  AppModal,
  Button,
  Card,
  ConfirmDialog,
  Screen,
  colors,
} from '../../../components';
import {
  nutritionService,
  type NutritionPlan,
  type NutritionPlanWorkout,
} from '../../../core/services/nutrition.service';
import { useSchedule } from '../hooks/useSchedule';
import { usePlanAdjustment } from '../hooks/usePlanAdjustment';
import { PlanCalendar } from '../components/PlanCalendar';
import { PlanBadge, PlanDayCards } from '../components/PlanDayCards';
import { PlanHistoryScreen } from './PlanHistoryScreen';
import { PlanSetupScreen } from './PlanSetupScreen';
import { PlanMealDetailScreen } from './PlanMealDetailScreen';
import { PlanWorkoutDetailScreen } from './PlanWorkoutDetailScreen';
import {
  amount,
  daysBetween,
  fullDate,
  planNames,
  shortDate,
} from '../plan-display';

export function ScheduleScreen({
  initialDate,
  initialPlan,
  initialPage = 'main',
  initialMealIndex = 0,
  initialWorkoutIndex,
  onOpenChat,
  onSubscreenChange,
  onEditProfile,
}: {
  initialDate?: string;
  initialPlan?: NutritionPlan;
  initialPage?: 'main' | 'history' | 'setup' | 'meal' | 'workout';
  initialMealIndex?: number;
  initialWorkoutIndex?: number;
  onOpenChat?: () => void;
  onSubscreenChange?: (open: boolean) => void;
  onEditProfile?: () => void;
}) {
  const [viewedPlan, setViewedPlan] = useState<NutritionPlan | null>(
    initialPlan ?? null,
  );
  const schedule = useSchedule(viewedPlan, initialDate);
  const {
    today,
    selectedDate,
    setSelectedDate,
    plan,
    selectedDay,
    loadingPlan,
    progressLoading,
    planError: error,
    dayError,
    adherence,
    mealStates,
    workoutStates,
    outsidePlan,
    futureDay,
    reload,
    retry,
  } = schedule;
  const [page, setPage] = useState<
    'main' | 'history' | 'setup' | 'meal' | 'workout'
  >(initialPage);
  const [mealIndex, setMealIndex] = useState(initialMealIndex);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [adjustmentMenuOpen, setAdjustmentMenuOpen] = useState(false);
  const [abandonConfirmOpen, setAbandonConfirmOpen] = useState(false);
  const [abandonLoading, setAbandonLoading] = useState(false);
  const [abandonError, setAbandonError] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    workout?: NutritionPlanWorkout;
    index: number;
  } | null>(null);
  const meals = selectedDay?.meals ?? [];
  const handledWorkoutRequest = useRef<string | null>(null);

  useEffect(() => {
    if (initialWorkoutIndex === undefined || !plan || !selectedDay) return;
    const requestKey = `${plan.id}:${selectedDate}:${initialWorkoutIndex}`;
    if (handledWorkoutRequest.current === requestKey) return;
    const workouts = selectedDay.workout
      ? Array.isArray(selectedDay.workout)
        ? selectedDay.workout
        : [selectedDay.workout]
      : [];
    const workout = workouts[initialWorkoutIndex];
    if (!workout) return;
    handledWorkoutRequest.current = requestKey;
    setDetail({ workout, index: initialWorkoutIndex });
    setPage('workout');
    onSubscreenChange?.(true);
  }, [
    initialWorkoutIndex,
    onSubscreenChange,
    plan,
    selectedDate,
    selectedDay,
  ]);

  useEffect(() => {
    if (initialDate) setSelectedDate(initialDate);
  }, [initialDate, setSelectedDate]);
  const mealKcal = meals.map(meal => meal.kcal ?? meal.estimated_kcal);
  const plannedKcal =
    adherence?.planned.kcal ??
    (mealKcal.length &&
    mealKcal.every(value => typeof value === 'number' && Number.isFinite(value))
      ? mealKcal.reduce<number>((sum, value) => sum + (value ?? 0), 0)
      : undefined);
  const adjustment = usePlanAdjustment({
    plan,
    date: selectedDate,
    today,
    meals,
    mealStates,
    onApplied: reload,
  });
  const pendingMeals = meals.filter((_, index) => {
    const state = mealStates.find(item => item.meal_index === index);
    return state && state.status !== 'FINISHED' && state.status !== 'SKIPPED';
  }).length;
  const adjustmentUnavailableReason =
    !plan || plan.status !== 'ACTIVE'
      ? 'Chỉ dùng được với kế hoạch đang theo.'
      : !selectedDay || outsidePlan
      ? 'Ngày đang chọn không thuộc kế hoạch này.'
      : selectedDate < today
      ? 'Chỉ điều chỉnh từ hôm nay trở đi.'
      : loadingPlan || progressLoading
      ? 'Đang tải lịch và dữ liệu ghi nhận.'
      : dayError || (!futureDay && mealStates.length !== meals.length)
      ? 'Chưa tải đủ trạng thái các bữa. Hãy thử tải lại.'
      : meals.length === 0
      ? 'Ngày này không có bữa ăn để điều chỉnh.'
      : !futureDay && pendingMeals === 0
      ? 'Ngày này không còn bữa chưa kết thúc.'
      : null;

  useEffect(() => {
    if (page === 'main' || page === 'meal') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (page === 'workout') setDetail(null);
        setPage('main');
        onSubscreenChange?.(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [page, onSubscreenChange]);

  const navigate = (
    next: 'main' | 'history' | 'setup' | 'meal' | 'workout',
  ) => {
    if (next === 'main') setDetail(null);
    setPage(next);
    onSubscreenChange?.(next !== 'main');
  };
  const openSetup = () => navigate('setup');
  const loadHistory = () => navigate('history');
  const abandonPlan = async () => {
    if (!plan || abandonLoading) return;
    setAbandonLoading(true);
    setAbandonError(null);
    try {
      const response = await nutritionService.updatePlan(plan.id, {
        status: 'ABANDONED',
      });
      if (viewedPlan) setViewedPlan(response.plan);
      setAbandonConfirmOpen(false);
      setAdjustmentMenuOpen(false);
      reload();
    } catch {
      setAbandonError('Chưa dừng được kế hoạch. Bạn thử lại sau nhé.');
      setAbandonConfirmOpen(false);
    } finally {
      setAbandonLoading(false);
    }
  };

  if (page === 'meal' && plan && meals[mealIndex])
    return (
      <PlanMealDetailScreen
        key={`${plan.id}:${selectedDate}:${mealIndex}`}
        plan={plan}
        date={selectedDate}
        meal={meals[mealIndex]}
        mealIndex={mealIndex}
        onBack={() => navigate('main')}
        onChanged={retry}
      />
    );
  if (page === 'workout' && plan && detail?.workout)
    return (
      <PlanWorkoutDetailScreen
        key={`${plan.id}:${selectedDate}:${detail.index}`}
        plan={plan}
        date={selectedDate}
        workout={detail.workout}
        workoutIndex={detail.index}
        onBack={() => navigate('main')}
        onChanged={retry}
      />
    );
  if (page === 'history')
    return (
      <PlanHistoryScreen
        onBack={() => navigate('main')}
        onSelect={item => {
          setViewedPlan(item);
          setSelectedDate(
            today >= item.date_from && today <= item.date_to
              ? today
              : item.date_from,
          );
          navigate('main');
        }}
      />
    );
  if (page === 'setup')
    return (
      <PlanSetupScreen
        today={today}
        onBack={() => navigate('main')}
        onEditProfile={onEditProfile}
        onApplied={startDate => {
          setViewedPlan(null);
          setSelectedDate(startDate);
          reload();
          navigate('main');
        }}
      />
    );

  return (
    <Screen edges={['top']}>
      <View className="min-h-[64px] px-ui-md flex-row items-center justify-between border-b border-brand-border bg-brand-surface">
        <Text
          accessibilityRole="header"
          className="text-ui-headlineLg text-brand-text"
        >
          Kế hoạch
        </Text>
        {onOpenChat ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở trợ lý AI"
            onPress={onOpenChat}
            className="min-h-ui-minTouchTarget px-ui-sm flex-row items-center gap-ui-xs rounded-ui-round bg-brand-primaryTint"
          >
            <Sparkles size={14} color={colors.primary} />
            <Text className="text-ui-labelSm text-brand-primary">AI Chat</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView
        contentContainerClassName="grow p-ui-md pb-ui-lg gap-ui-sm"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loadingPlan && !!plan}
            onRefresh={reload}
            tintColor={colors.primary}
          />
        }
      >
        {viewedPlan ? (
          <Button
            variant="text"
            onPress={() => {
              setViewedPlan(null);
              setSelectedDate(today);
            }}
          >
            Về kế hoạch đang theo
          </Button>
        ) : null}
        {plan ? (
          <>
            <Card className="gap-ui-sm">
              <View className="flex-row items-start justify-between gap-ui-sm">
                <View className="flex-1 gap-ui-xs">
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    {viewedPlan ? 'Kế hoạch đang xem' : 'Kế hoạch đang theo'}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Lịch sử kế hoạch"
                  onPress={loadHistory}
                  className="w-ui-minTouchTarget h-ui-minTouchTarget -mt-ui-xs -mr-ui-xs items-center justify-center rounded-ui-round bg-brand-primaryTint"
                >
                  <History size={19} color={colors.primary} />
                </Pressable>
              </View>
              <View className="flex-row items-center gap-ui-sm">
                <Text
                  numberOfLines={2}
                  className="flex-1 text-ui-titleMd text-brand-text"
                >
                  {plan.title || 'Kế hoạch của bạn'}
                </Text>
                <PlanBadge
                  label={
                    plan.status === 'ACTIVE' && today < plan.date_from
                      ? 'Sắp tới'
                      : plan.status
                      ? planNames[plan.status]
                      : 'Kế hoạch'
                  }
                  positive={
                    plan.status === 'ACTIVE' || plan.status === 'COMPLETED'
                  }
                  danger={plan.status === 'ABANDONED'}
                />
              </View>
              <View className="flex-row items-center gap-ui-xs">
                <CalendarDays size={14} color={colors.mutedText} />
                <Text className="text-ui-labelSm text-brand-mutedText flex-1">
                  {fullDate(plan.date_from)} – {fullDate(plan.date_to)} (
                  {daysBetween(plan.date_from, plan.date_to)} ngày)
                </Text>
              </View>
              <View className="flex-row gap-ui-sm">
                {viewedPlan?.status === 'ACTIVE' ? (
                  <Button
                    size="small"
                    variant="outline"
                    className="flex-1"
                    onPress={() => setAbandonConfirmOpen(true)}
                    labelNumberOfLines={1}
                  >
                    Dừng kế hoạch
                  </Button>
                ) : (
                  <Button
                    size="small"
                    className="flex-1"
                    onPress={openSetup}
                    labelNumberOfLines={1}
                  >
                    Tạo kế hoạch mới
                  </Button>
                )}
                <Button
                  size="small"
                  variant="outline"
                  className="flex-1"
                  onPress={() => setAdjustmentMenuOpen(true)}
                  labelNumberOfLines={1}
                >
                  Điều chỉnh
                </Button>
              </View>
            </Card>
          </>
        ) : null}
        <PlanCalendar
          key={plan?.id ?? 'no-plan'}
          selectedDate={selectedDate}
          today={today}
          onSelectDate={setSelectedDate}
        />
        {loadingPlan && !plan ? (
          <View className="flex-1 justify-center items-center gap-ui-md py-ui-xl">
            <ActivityIndicator color={colors.primary} />
            <Text className="text-ui-bodySm text-brand-mutedText">
              Đang tải kế hoạch…
            </Text>
          </View>
        ) : error ? (
          <View className="gap-ui-sm">
            <Alert tone="error" message={error} />
            <Button variant="outline" onPress={retry}>
              Thử lại
            </Button>
          </View>
        ) : !plan || outsidePlan ? (
          <View className="flex-1 justify-center py-ui-lg">
            <Card padding="large" className="gap-ui-md items-center">
              <View className="w-[64px] h-[64px] rounded-ui-round bg-brand-primaryTint items-center justify-center">
                <CalendarPlus size={30} color={colors.primary} />
              </View>
              <Text className="text-ui-titleMd text-brand-text text-center">
                {outsidePlan
                  ? 'Ngày ngoài kế hoạch'
                  : 'Bạn chưa có kế hoạch nào'}
              </Text>
              <Text className="text-ui-bodySm text-brand-mutedText text-center">
                {outsidePlan
                  ? 'Kế hoạch hiện tại chưa có lịch cho ngày bạn chọn. Hãy chọn ngày trong khoảng thời gian của kế hoạch.'
                  : 'Mở danh sách kế hoạch để tạo kế hoạch ăn uống và tập luyện theo mục tiêu của bạn.'}
              </Text>
              <Button fullWidth onPress={openSetup}>
                Tạo kế hoạch mới
              </Button>
              <Button fullWidth variant="outline" onPress={loadHistory}>
                Xem danh sách kế hoạch
              </Button>
            </Card>
          </View>
        ) : (
          <>
            {futureDay ? (
              <Alert
                tone="warning"
                message="Đây là lịch cho ngày sắp tới. Bạn chưa có kết quả ăn uống và tập luyện để ghi nhận cho ngày này."
              />
            ) : null}
            {dayError ? (
              <View className="gap-ui-xs">
                <Alert tone="warning" message={dayError} />
                <Button size="small" variant="text" onPress={retry}>
                  Tải lại tiến độ
                </Button>
              </View>
            ) : null}
            {progressLoading ? (
              <View className="flex-row items-center gap-ui-sm">
                <ActivityIndicator size="small" color={colors.primary} />
                <Text className="text-ui-labelSm text-brand-mutedText">
                  Đang tải tiến độ ngày {shortDate(selectedDate)}…
                </Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Xem tổng kết ngày ${selectedDate}`}
              onPress={() => setSummaryOpen(true)}
            >
              <Card
                padding="small"
                className="flex-row items-center gap-ui-sm !bg-brand-primaryTint"
              >
                <BarChart3 size={19} color={colors.primary} />
                <View className="flex-1 gap-ui-xs">
                  <Text className="text-ui-bodySm font-semibold text-brand-primary">
                    Tổng kết ngày {shortDate(selectedDate)}
                  </Text>
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    Dự kiến {amount(plannedKcal, 'kcal')} ·{' '}
                    {futureDay
                      ? 'Chưa đến ngày ghi nhận'
                      : `Đã ghi nhận ${amount(adherence?.actual.kcal, 'kcal')}`}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.primary} />
              </Card>
            </Pressable>
            <PlanDayCards
              selectedDay={selectedDay}
              plannedKcal={plannedKcal}
              selectedDate={selectedDate}
              today={today}
              mealStates={mealStates}
              workoutStates={workoutStates}
              progressLoading={progressLoading}
              onMealPress={(_, index) => {
                setMealIndex(index);
                navigate('meal');
              }}
              onWorkoutPress={(workout, index) => {
                setDetail({ workout, index });
                navigate('workout');
              }}
            />
          </>
        )}
      </ScrollView>

      <AppModal
        visible={adjustmentMenuOpen || adjustment.visible}
        title={
          adjustment.visible ? 'Chỉnh các bữa còn lại' : 'Điều chỉnh kế hoạch'
        }
        onRequestClose={() => {
          if (adjustment.visible) adjustment.close();
          else setAdjustmentMenuOpen(false);
        }}
        dismissOnBackdrop={!adjustment.loading}
        footer={
          adjustment.visible ? (
            <Button loading={adjustment.loading} onPress={adjustment.submit}>
              {adjustment.preview
                ? 'Áp dụng điều chỉnh'
                : 'Xem trước điều chỉnh'}
            </Button>
          ) : undefined
        }
      >
        {adjustment.visible ? (
          <>
            <Text className="text-ui-bodyMd text-brand-text">
              Điều chỉnh các bữa chưa kết thúc từ ngày {fullDate(selectedDate)}.
              Bạn sẽ xem thay đổi trước khi quyết định áp dụng.
            </Text>
            {adjustment.preview ? (
              <Card className="gap-ui-sm">
                <Text className="text-ui-titleMd text-brand-text">
                  Bản điều chỉnh
                </Text>
                <Text className="text-ui-bodyMd text-brand-text">
                  {adjustment.preview.summary.changed_meals.length} bữa được
                  thay đổi
                </Text>
                <Text className="text-ui-bodyMd text-brand-text">
                  Mục tiêu:{' '}
                  {amount(adjustment.preview.summary.target_kcal, 'kcal/ngày')}
                </Text>
                {adjustment.preview.warnings.includes(
                  'WORKOUT_NOT_REPLANNED',
                ) ? (
                  <Alert
                    tone="info"
                    message="Bản điều chỉnh này chỉ thay đổi phần ăn uống. Lịch tập được giữ nguyên."
                  />
                ) : null}
              </Card>
            ) : null}
            {adjustment.error ? (
              <Alert tone="error" message={adjustment.error} />
            ) : null}
          </>
        ) : (
          <View className="gap-ui-sm">
            {abandonError ? <Alert tone="error" message={abandonError} /> : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Chỉnh các bữa còn lại"
              accessibilityState={{ disabled: !!adjustmentUnavailableReason }}
              disabled={!!adjustmentUnavailableReason}
              onPress={() => {
                setAdjustmentMenuOpen(false);
                adjustment.open();
              }}
              className={`min-h-ui-buttonLargeHeight justify-center rounded-ui-md border border-brand-border px-ui-md py-ui-sm ${
                adjustmentUnavailableReason ? 'opacity-50' : 'bg-brand-surface'
              }`}
            >
              <Text className="text-ui-labelLg text-brand-text">
                Chỉnh các bữa còn lại
              </Text>
              <Text className="text-ui-bodySm text-brand-mutedText">
                Dựa trên nhật ký và trạng thái bữa đã ghi nhận.
              </Text>
              {adjustmentUnavailableReason ? (
                <Text className="text-ui-labelSm text-brand-mutedText">
                  {adjustmentUnavailableReason}
                </Text>
              ) : null}
            </Pressable>
            {plan?.status === 'ACTIVE' ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Dừng kế hoạch"
                onPress={() => setAbandonConfirmOpen(true)}
                className="min-h-ui-buttonLargeHeight justify-center rounded-ui-md border border-brand-border bg-brand-surface px-ui-md py-ui-sm"
              >
                <Text className="text-ui-labelLg text-brand-text">
                  Dừng kế hoạch
                </Text>
                <Text className="text-ui-bodySm text-brand-mutedText">
                  Kế hoạch sẽ chuyển sang trạng thái đã bỏ.
                </Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </AppModal>
      <ConfirmDialog
        visible={abandonConfirmOpen}
        title="Dừng kế hoạch này?"
        description="Kế hoạch sẽ được đánh dấu là đã bỏ. Bạn vẫn có thể xem lại kế hoạch trong Lịch sử kế hoạch."
        confirmLabel="Dừng kế hoạch"
        confirmVariant="danger"
        loading={abandonLoading}
        dismissOnBackdrop={!abandonLoading}
        onCancel={() => {
          if (!abandonLoading) setAbandonConfirmOpen(false);
        }}
        onConfirm={abandonPlan}
      />
      <AppModal
        visible={summaryOpen}
        title={`Tổng kết ngày ${shortDate(selectedDate)}`}
        onRequestClose={() => setSummaryOpen(false)}
      >
        <Text className="text-ui-bodyMd text-brand-text">
          Calo dự kiến: {amount(plannedKcal, 'kcal')}
        </Text>
        {!futureDay ? (
          <>
            <Text className="text-ui-bodyMd text-brand-text">
              Đã ghi nhận: {amount(adherence?.actual.kcal, 'kcal')}
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              Vận động: {amount(adherence?.actual.workout_minutes, 'phút')}
            </Text>
          </>
        ) : null}
        <Text className="text-ui-labelSm text-brand-mutedText">
          {futureDay
            ? 'Chưa đến ngày ghi nhận kết quả. Đây là lịch dự kiến của bạn.'
            : 'Lượng thực tế được lấy từ nhật ký đã ghi nhận trong ngày.'}
        </Text>
      </AppModal>
    </Screen>
  );
}
