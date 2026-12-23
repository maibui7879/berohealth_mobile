import { useEffect, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { CalendarDays, ChevronLeft } from 'lucide-react-native';
import Sparkles from 'lucide-react-native/icons/sparkles';
import {
  Alert,
  Button,
  Card,
  Screen,
  TextField,
  colors,
} from '../../../components';
import { useAuth } from '../../../core/auth';
import {
  aiService,
  type SuggestPlanResult,
} from '../../../core/services/ai.service';
import {
  nutritionService,
  type NutritionPlan,
} from '../../../core/services/nutrition.service';
import { PlanMonthPicker } from '../components/PlanCalendar';
import {
  amount,
  daysBetween,
  diets,
  fromDate,
  fullDate,
  goals,
  mealNames,
  message,
} from '../plan-display';
import { localDate } from '../hooks/useSchedule';

function planEndDate(
  startDate: string,
  period: 'week' | 'month' | 'custom',
  customDays: string,
) {
  const start = fromDate(startDate);
  const end = new Date(start);
  if (period === 'month') {
    const lastDay = new Date(
      start.getFullYear(),
      start.getMonth() + 2,
      0,
    ).getDate();
    end.setMonth(start.getMonth() + 1, Math.min(start.getDate(), lastDay));
    end.setDate(end.getDate() - 1);
  } else {
    const duration =
      period === 'week' ? 7 : Math.max(1, Number(customDays) || 1);
    end.setDate(end.getDate() + duration - 1);
  }
  return localDate(end);
}

function nextAvailableStartDate(
  earliestDate: string,
  plans: NutritionPlan[],
  getEndDate: (startDate: string) => string,
) {
  let candidate = earliestDate;
  while (true) {
    const endDate = getEndDate(candidate);
    const conflict = plans
      .filter(plan => plan.date_from <= endDate && plan.date_to >= candidate)
      .sort((first, second) => second.date_to.localeCompare(first.date_to))[0];
    if (!conflict) return candidate;
    const next = fromDate(conflict.date_to);
    next.setDate(next.getDate() + 1);
    candidate = localDate(next);
  }
}

export function PlanSetupScreen({
  today,
  onBack,
  onApplied,
  onEditProfile,
}: {
  today: string;
  onBack: () => void;
  onApplied: (startDate: string) => void;
  onEditProfile?: () => void;
}) {
  const { user } = useAuth();
  const profile = user?.profile;
  const preferences = user?.setting?.schedule_preferences;
  const [title, setTitle] = useState('');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [startDate, setStartDate] = useState(today);
  const [startDateChanged, setStartDateChanged] = useState(false);
  const [activePlans, setActivePlans] = useState<NutritionPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'week' | 'month' | 'custom'>('week');
  const [customDays, setCustomDays] = useState('7');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [scheduleExpanded, setScheduleExpanded] = useState(false);
  const [preview, setPreview] = useState<SuggestPlanResult | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    nutritionService
      .listPlans({ status: 'ACTIVE', is_template: false }, controller.signal)
      .then(plans => {
        if (!controller.signal.aborted)
          setActivePlans(plans.filter(plan => plan.status === 'ACTIVE'));
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setPlansError('Không tải được các ngày đã có kế hoạch. Hãy thử lại.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setPlansLoading(false);
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (generating || applying) return true;
        if (!previewOpen) return false;
        setPreviewOpen(false);
        return true;
      },
    );
    return () => subscription.remove();
  }, [previewOpen, generating, applying]);
  const endDate = planEndDate(startDate, period, customDays);
  useEffect(() => {
    if (plansLoading || plansError || startDateChanged) return;
    setStartDate(
      nextAvailableStartDate(today, activePlans, candidate =>
        planEndDate(candidate, period, customDays),
      ),
    );
  }, [
    activePlans,
    customDays,
    period,
    plansError,
    plansLoading,
    startDateChanged,
    today,
  ]);
  const allergies = user?.allergies
    ?.map(item => (typeof item === 'string' ? item : item.allergen_name))
    .join(', ');

  const generate = async () => {
    if (generating) return;
    if (plansLoading) return;
    if (plansError) {
      setError(plansError);
      return;
    }
    if (!title.trim()) {
      setTitleError('Nhập tên kế hoạch trước khi tạo bản xem trước.');
      return;
    }
    setTitleError(undefined);
    const count = Number(customDays);
    if (
      period === 'custom' &&
      (!Number.isInteger(count) || count < 1 || count > 31)
    ) {
      setError('Thời lượng tùy chỉnh từ 1 đến 31 ngày.');
      return;
    }
    const requestedEndDate = planEndDate(startDate, period, customDays);
    if (
      activePlans.some(
        item => item.date_from <= requestedEndDate && item.date_to >= startDate,
      )
    ) {
      setError(
        'Khoảng ngày này trùng với kế hoạch đang theo. Hãy chọn ngày trống.',
      );
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const result = await aiService.suggestPlanWith({
        start_date: startDate,
        ...(period === 'custom'
          ? { duration_days: count }
          : {
              period:
                period === 'month' ? ('MONTH' as const) : ('WEEK' as const),
            }),
      });
      if (!result.days?.length)
        throw new Error('Chưa tạo được lịch. Vui lòng thử lại.');
      setPreview(result);
      setPreviewOpen(true);
    } catch (reason) {
      setError(
        message(reason, 'Không thể tạo bản xem trước. Vui lòng thử lại.'),
      );
    } finally {
      setGenerating(false);
    }
  };
  const apply = async () => {
    if (!preview?.days.length || applying) return;
    const newStartDate =
      preview.start_date ?? preview.days[0]?.date ?? startDate;
    const newEndDate =
      preview.end_date ?? preview.days[preview.days.length - 1]?.date;
    if (
      activePlans.some(
        item =>
          item.date_from <= (newEndDate ?? newStartDate) &&
          item.date_to >= newStartDate,
      )
    ) {
      setError(
        'Khoảng ngày kế hoạch bị trùng. Hãy đóng bản xem trước và chọn ngày trống.',
      );
      return;
    }
    setApplying(true);
    setError(null);
    try {
      const saved = await nutritionService.createPlan({
        date_from: newStartDate,
        date_to: newEndDate,
        title: title.trim(),
        goal_summary: preview.goal_summary,
        goal_snapshot: {
          daily_kcal_target: profile?.daily_kcal_target ?? null,
          goal_type: profile?.goal_type ?? null,
          diet_type: profile?.diet_type ?? null,
        },
        items: preview.days,
      });
      setPreviewOpen(false);
      onApplied(saved.plan.date_from);
    } catch (reason) {
      setError(
        message(reason, 'Không thể áp dụng kế hoạch. Vui lòng thử lại.'),
      );
    } finally {
      setApplying(false);
    }
  };

  if (previewOpen && preview) {
    return (
      <Screen edges={['top', 'bottom']}>
        <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại thiết lập kế hoạch"
            disabled={applying}
            onPress={() => setPreviewOpen(false)}
            className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
          >
            <ChevronLeft size={19} color={colors.text} />
          </Pressable>
          <Text className="flex-1 text-ui-titleMd text-brand-text">
            Xem trước kế hoạch
          </Text>
        </View>
        <ScrollView contentContainerClassName="p-ui-md gap-ui-md">
          <Text className="text-ui-headlineMd text-brand-text">
            {title.trim()}
          </Text>
          <Text className="text-ui-bodyMd text-brand-text">
            {preview.goal_summary}
          </Text>
          {preview?.days.map(day => (
            <Card key={day.day} className="gap-ui-sm">
              <Text className="text-ui-titleMd text-brand-text">
                Ngày {day.day}
                {day.date ? ` · ${fullDate(day.date)}` : ''}
              </Text>
              {day.meals.map((meal, i) => (
                <View key={i} className="gap-ui-xs">
                  <Text className="text-ui-labelSm text-brand-mutedText">
                    {mealNames[meal.meal_type]} · {meal.scheduled_time ?? '—'} ·{' '}
                    {amount(meal.kcal, 'kcal')}
                  </Text>
                  <Text className="text-ui-bodyMd text-brand-text">
                    {meal.suggestion}
                  </Text>
                </View>
              ))}
              {day.workout ? (
                <Text className="text-ui-bodySm text-brand-primary">
                  {day.workout.activity ?? 'Buổi tập'} ·{' '}
                  {amount(day.workout.duration_minutes, 'phút')}
                </Text>
              ) : (
                <Text className="text-ui-labelSm text-brand-mutedText">
                  Ngày hồi phục
                </Text>
              )}
            </Card>
          ))}
          {plansError ? <Alert tone="error" message={plansError} /> : null}
          {error ? <Alert tone="error" message={error} /> : null}
        </ScrollView>
        <View className="border-t border-brand-border bg-brand-surface p-ui-md gap-ui-sm">
          <Text className="text-ui-labelSm text-brand-mutedText">
            Kế hoạch mới chỉ được lưu sau khi bạn bấm áp dụng. Ngày của các kế
            hoạch đang theo không được trùng nhau.
          </Text>
          <Button fullWidth loading={applying} onPress={apply}>
            Áp dụng kế hoạch
          </Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
          <Pressable
            disabled={generating || applying}
            accessibilityRole="button"
            accessibilityLabel="Quay lại kế hoạch"
            onPress={onBack}
            className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
          >
            <ChevronLeft size={19} color={colors.text} />
          </Pressable>
          <Text className="text-ui-titleMd text-brand-text">
            Thiết lập kế hoạch mới
          </Text>
        </View>
        <ScrollView
          contentContainerClassName="p-ui-md gap-ui-md pb-ui-lg"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <Card>
            <TextField
              label="Tên kế hoạch"
              placeholder="Ví dụ: Kế hoạch giảm cân tuần 1"
              value={title}
              onChangeText={value => {
                setTitle(value);
                setTitleError(undefined);
              }}
              maxLength={200}
              editable={!generating}
              error={titleError}
              returnKeyType="done"
            />
          </Card>
          <Card className="gap-ui-sm">
            <Text className="text-ui-titleMd text-brand-text">
              Ngày bắt đầu
            </Text>
            <Pressable
              disabled={generating}
              accessibilityRole="button"
              accessibilityLabel="Chọn ngày bắt đầu kế hoạch"
              onPress={() => setCalendarOpen(true)}
              className="min-h-ui-fieldMinHeight rounded-ui-sm border border-brand-border px-ui-sm flex-row items-center gap-ui-sm"
            >
              <CalendarDays size={17} color={colors.primary} />
              <Text className="flex-1 text-ui-bodyMd text-brand-text">
                {fullDate(startDate)}
              </Text>
              <CalendarDays size={15} color={colors.text} />
            </Pressable>
            <Text className="text-ui-labelSm text-brand-mutedText">
              Bạn có thể chọn từ hôm nay hoặc ngày sắp tới.
            </Text>
          </Card>
          {calendarOpen ? (
            <Card className="gap-ui-sm">
              <PlanMonthPicker
                selectedDate={startDate}
                today={today}
                minDate={today}
                onSelectDate={date => {
                  setStartDate(date);
                  setStartDateChanged(true);
                  setCalendarOpen(false);
                }}
              />
              <Button
                size="small"
                variant="text"
                onPress={() => setCalendarOpen(false)}
              >
                Đóng lịch
              </Button>
            </Card>
          ) : null}
          <Card className="gap-ui-sm">
            <Text className="text-ui-titleMd text-brand-text">Thời lượng</Text>
            <View className="flex-row gap-ui-xs">
              {(
                [
                  ['week', '7 ngày'],
                  ['month', 'Một tháng'],
                  ['custom', 'Tùy chỉnh'],
                ] as const
              ).map(([key, label]) => (
                <Button
                  key={key}
                  size="small"
                  className={`flex-1 ${
                    period === key ? 'border border-brand-primary' : ''
                  }`}
                  disabled={generating}
                  variant={period === key ? 'secondary' : 'outline'}
                  onPress={() => setPeriod(key)}
                >
                  {label}
                </Button>
              ))}
            </View>
            {period === 'custom' ? (
              <TextField
                label="Số ngày"
                value={customDays}
                onChangeText={setCustomDays}
                keyboardType="number-pad"
                editable={!generating}
              />
            ) : null}
            <View className="rounded-ui-sm bg-brand-background p-ui-sm flex-row gap-ui-sm">
              <Text className="flex-1 text-ui-labelSm text-brand-mutedText">
                Khoảng ngày dự kiến
              </Text>
              <Text className="flex-1 text-ui-labelSm text-brand-text">
                {fullDate(startDate)} – {fullDate(endDate)} (
                {daysBetween(startDate, endDate)} ngày)
              </Text>
            </View>
            <Text className="text-ui-labelSm text-brand-mutedText">
              {period === 'month'
                ? 'Gói Một tháng được tính theo tháng lịch kể từ ngày bắt đầu.'
                : 'Bạn sẽ được xem lại kế hoạch trước khi áp dụng.'}
            </Text>
          </Card>
          <Card className="gap-ui-sm">
            <View className="flex-row items-center gap-ui-sm">
              <Text className="flex-1 text-ui-titleMd text-brand-text">
                Thông tin dùng để tạo kế hoạch
              </Text>
              {onEditProfile ? (
                <Button
                  size="small"
                  variant="text"
                  disabled={generating}
                  onPress={onEditProfile}
                >
                  Chỉnh sửa
                </Button>
              ) : null}
            </View>
            {[
              [
                'Mục tiêu',
                goals[profile?.goal_type ?? ''] ?? 'Chưa có dữ liệu',
              ],
              [
                'Calo mục tiêu',
                amount(profile?.daily_kcal_target, 'kcal/ngày'),
              ],
              [
                'Chế độ ăn',
                diets[profile?.diet_type ?? ''] ?? 'Chưa có dữ liệu',
              ],
              ['Dị ứng', allergies || 'Chưa khai báo'],
            ].map(([label, value]) => (
              <View key={label} className="flex-row gap-ui-md">
                <Text className="flex-1 text-ui-bodySm text-brand-mutedText">
                  {label}
                </Text>
                <Text className="flex-1 text-right text-ui-bodySm text-brand-text">
                  {value}
                </Text>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: scheduleExpanded }}
              onPress={() => setScheduleExpanded(value => !value)}
              className="border-t border-brand-border pt-ui-sm mt-ui-xs min-h-ui-minTouchTarget justify-center"
            >
              <View className="flex-row items-center justify-between">
                <Text className="text-ui-bodyMd font-semibold text-brand-text">
                  Lịch sinh hoạt
                </Text>
                <Text className="text-brand-mutedText">
                  {scheduleExpanded ? '⌃' : '⌄'}
                </Text>
              </View>
              <Text className="text-ui-labelSm text-brand-mutedText">
                Dùng giờ ăn và khung giờ tập đã cài đặt
              </Text>
            </Pressable>
            {scheduleExpanded ? (
              <View className="gap-ui-xs">
                <Text className="text-ui-bodySm text-brand-mutedText">
                  Thức dậy: {preferences?.wake_time ?? 'Chưa cài đặt'} · Đi ngủ:{' '}
                  {preferences?.sleep_time ?? 'Chưa cài đặt'}
                </Text>
                <Text className="text-ui-bodySm text-brand-mutedText">
                  Giờ làm: {preferences?.work_start_time ?? '—'} –{' '}
                  {preferences?.work_end_time ?? '—'}
                </Text>
                <Text className="text-ui-bodySm text-brand-mutedText">
                  Giờ ăn:{' '}
                  {Object.values(user?.setting?.meal_times ?? {}).join(' · ') ||
                    'Chưa cài đặt'}
                </Text>
              </View>
            ) : null}
          </Card>
          {plansError ? <Alert tone="error" message={plansError} /> : null}
          {error ? <Alert tone="error" message={error} /> : null}
        </ScrollView>
        <View className="border-t border-brand-border bg-brand-surface p-ui-md gap-ui-xs">
          <Text className="text-ui-labelSm text-brand-mutedText">
            Bạn sẽ được xem lại kế hoạch trước khi quyết định tiếp theo.
          </Text>
          <Button
            fullWidth
            loading={generating || plansLoading}
            disabled={!!plansError}
            onPress={generate}
            startIcon={<Sparkles size={14} color={colors.onPrimary} />}
          >
            Tạo bản xem trước
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
