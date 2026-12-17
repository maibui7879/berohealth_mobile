import { useEffect, useState } from 'react';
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
import Sparkles from 'lucide-react-native/icons/sparkles';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import Layers from 'lucide-react-native/icons/layers';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import {
  Alert,
  AppModal,
  Button,
  Card,
  Screen,
  colors,
} from '../../../components';
import {
  type NutritionPlan,
  type NutritionPlanMeal,
  type NutritionPlanWorkout,
} from '../../../core/services/nutrition.service';
import { useSchedule } from '../hooks/useSchedule';
import { usePlanAdjustment } from '../hooks/usePlanAdjustment';
import { PlanCalendar } from '../components/PlanCalendar';
import { PlanBadge, PlanDayCards } from '../components/PlanDayCards';
import { PlanHistoryScreen } from './PlanHistoryScreen';
import { PlanSetupScreen } from './PlanSetupScreen';
import {
  amount,
  daysBetween,
  fullDate,
  mealNames,
  planNames,
  shortDate,
} from '../plan-display';

export function ScheduleScreen({
  onOpenChat,
  onSubscreenChange,
  onEditProfile,
}: {
  onOpenChat?: () => void;
  onSubscreenChange?: (open: boolean) => void;
  onEditProfile?: () => void;
}) {
  const [viewedPlan, setViewedPlan] = useState<NutritionPlan | null>(null);
  const schedule = useSchedule(viewedPlan);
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
  const [page, setPage] = useState<'main' | 'history' | 'setup'>('main');
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [detail, setDetail] = useState<{
    meal?: NutritionPlanMeal;
    workout?: NutritionPlanWorkout;
    index: number;
  } | null>(null);
  const meals = selectedDay?.meals ?? [];
  const adjustment = usePlanAdjustment({
    plan,
    date: selectedDate,
    today,
    meals,
    mealStates,
    onApplied: reload,
  });
  const mealKcal = meals.map(meal => meal.kcal ?? meal.estimated_kcal);
  const plannedKcal =
    adherence?.planned.kcal ??
    (mealKcal.length &&
    mealKcal.every(value => typeof value === 'number' && Number.isFinite(value))
      ? mealKcal.reduce<number>((sum, value) => sum + (value ?? 0), 0)
      : undefined);

  useEffect(() => {
    if (page === 'main') return;
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        setPage('main');
        onSubscreenChange?.(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [page, onSubscreenChange]);

  const navigate = (next: 'main' | 'history' | 'setup') => {
    setPage(next);
    onSubscreenChange?.(next !== 'main');
  };
  const openSetup = () => navigate('setup');
  const loadHistory = () => navigate('history');

  if (page === 'history')
    return (
      <PlanHistoryScreen
        onBack={() => navigate('main')}
        onCreate={openSetup}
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
        hasActivePlan={!!schedule.activePlan}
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
                  <Text className="text-ui-titleMd text-brand-text">
                    {plan.title || 'Kế hoạch của bạn'}
                  </Text>
                </View>
                <PlanBadge
                  label={plan.status ? planNames[plan.status] : 'Kế hoạch'}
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
                <Button
                  size="small"
                  variant="outline"
                  startIcon={<Layers size={13} color={colors.primary} />}
                  className="flex-1"
                  onPress={() => {
                    loadHistory();
                  }}
                >
                  Lịch sử kế hoạch
                </Button>
                <Button
                  size="small"
                  startIcon={
                    <SlidersHorizontal size={13} color={colors.onPrimary} />
                  }
                  className="flex-1"
                  disabled={
                    loadingPlan ||
                    progressLoading ||
                    (!futureDay && mealStates.length !== meals.length) ||
                    outsidePlan ||
                    selectedDate < today ||
                    plan.status !== 'ACTIVE'
                  }
                  onPress={adjustment.open}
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
              <Button
                fullWidth
                variant="outline"
                onPress={() => {
                  loadHistory();
                }}
              >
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
              onMealPress={(meal, index) => setDetail({ meal, index })}
              onWorkoutPress={(workout, index) => setDetail({ workout, index })}
            />
          </>
        )}
      </ScrollView>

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
      <AppModal
        visible={!!detail}
        title={
          detail?.meal
            ? mealNames[detail.meal.meal_type ?? ''] ?? 'Bữa ăn'
            : 'Buổi tập'
        }
        onRequestClose={() => setDetail(null)}
      >
        <Text className="text-ui-titleMd text-brand-text">
          {detail?.meal?.suggestion ??
            detail?.workout?.activity ??
            'Chưa có tên'}
        </Text>
        {detail?.meal ? (
          <>
            <Text className="text-ui-bodyMd text-brand-text">
              Khẩu phần tham chiếu: {amount(detail.meal.weight_g, 'g')}
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              Dự kiến:{' '}
              {amount(detail.meal.kcal ?? detail.meal.estimated_kcal, 'kcal')}
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              {futureDay
                ? 'Chưa đến ngày ghi nhận bữa ăn này.'
                : `Đã ghi nhận cho bữa này: ${amount(
                    mealStates.find(item => item.meal_index === detail.index)
                      ?.actual.kcal,
                    'kcal',
                  )}`}
            </Text>
          </>
        ) : (
          <>
            <Text className="text-ui-bodyMd text-brand-text">
              Thời lượng: {amount(detail?.workout?.duration_minutes, 'phút')}
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              {detail?.workout?.note || 'Chưa có ghi chú cho buổi tập.'}
            </Text>
          </>
        )}
      </AppModal>
      <AppModal
        visible={adjustment.visible}
        title="Điều chỉnh kế hoạch"
        onRequestClose={adjustment.close}
        dismissOnBackdrop={!adjustment.loading}
        footer={
          <Button loading={adjustment.loading} onPress={adjustment.submit}>
            {adjustment.preview ? 'Áp dụng điều chỉnh' : 'Xem trước điều chỉnh'}
          </Button>
        }
      >
        <Text className="text-ui-bodyMd text-brand-text">
          Điều chỉnh nhẹ các bữa chưa kết thúc từ ngày {fullDate(selectedDate)}.
          Bạn sẽ xem thay đổi trước khi quyết định áp dụng.
        </Text>
        {adjustment.preview ? (
          <Card className="gap-ui-sm">
            <Text className="text-ui-titleMd text-brand-text">
              Bản điều chỉnh
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              {adjustment.preview.summary.changed_meals.length} bữa được thay
              đổi
            </Text>
            <Text className="text-ui-bodyMd text-brand-text">
              Mục tiêu:{' '}
              {amount(adjustment.preview.summary.target_kcal, 'kcal/ngày')}
            </Text>
            {adjustment.preview.warnings.includes('WORKOUT_NOT_REPLANNED') ? (
              <Alert
                tone="info"
                message="Bản điều chỉnh này chỉ thay đổi phần ăn uống. Lịch tập của bạn được giữ nguyên."
              />
            ) : null}
          </Card>
        ) : null}
        {adjustment.error ? (
          <Alert tone="error" message={adjustment.error} />
        ) : null}
      </AppModal>
    </Screen>
  );
}
