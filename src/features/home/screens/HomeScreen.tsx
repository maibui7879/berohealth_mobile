import { Activity, Apple, BarChart3, Bike, BookOpen, CalendarDays, Camera, ChevronRight, CircleCheck, Dumbbell, Flame, Footprints, HeartPulse, Info, Library, PersonStanding, Plus, Utensils, Waves, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, AppState, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { colors, radii, spacing, typography } from '../../../components';
import { useAuth } from '../../../core/auth';
import { nutritionService, type DailyDashboard, type DiaryMeal, type MacroTargets, type PlanAdherenceResponse } from '../../../core/services/nutrition.service';
import { formatWeightKg, hasHandledWeightPrompt, markWeightPromptHandled, saveTodayWeight } from '../../../core/services/weight.service';
import { wellnessService, type WaterBeverageType, type WaterLog } from '../../../core/services/wellness.service';
import { workoutService, type Workout } from '../../../core/services/workout.service';
import { WeightEntryModal } from '../../weight/components/WeightEntryModal';
import { WaterEntryModal, WATER_BEVERAGE_OPTIONS } from '../components/WaterEntryModal';

type HomeScreenProps = { onOpenDiary: () => void; onOpenFoodSearch: () => void; onOpenSchedule: () => void; onOpenScan: () => void; onOpenAiPlan: () => void; onOpenWorkout: () => void; onOpenWorkoutLibrary: () => void; onOpenStats: () => void; onOpenNextMeal: (date: string) => void; onOpenNextWorkout: (date: string) => void; userName?: string | null };

function dateKey(value = new Date()) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
function dateLabel(value: string) { const date = new Date(`${value}T00:00:00`); return `${date.getDate()}/${date.getMonth() + 1}`; }
function mealLabel(type?: string | null) { return ({ BREAKFAST: 'Bữa sáng', LUNCH: 'Bữa trưa', DINNER: 'Bữa tối', SNACK: 'Bữa phụ', PRE_WORKOUT: 'Trước tập', POST_WORKOUT: 'Sau tập' })[type ?? ''] ?? 'Bữa ăn'; }
const mealIconMap = { BREAKFAST: Apple, LUNCH: Utensils, DINNER: Utensils, SNACK: Apple, PRE_WORKOUT: Flame, POST_WORKOUT: Flame } as const;
function mealIcon(type?: string | null) { return mealIconMap[type as keyof typeof mealIconMap] ?? Utensils; }
const activityLabels: Record<string, string> = { RUNNING: 'Chạy bộ', CYCLING: 'Đạp xe', WEIGHT_LIFTING: 'Tập tạ', WEIGHT_TRAINING: 'Tập tạ', YOGA: 'Yoga', SWIMMING: 'Bơi lội', CARDIO: 'Cardio', WALKING: 'Đi bộ', HIIT: 'HIIT', STRETCHING: 'Giãn cơ' };
function activityLabel(type?: string | null) { const key = (type ?? '').toUpperCase(); return activityLabels[key] ?? (type ? type.replace(/_/g, ' ').toLowerCase().replace(/^./, char => char.toUpperCase()) : 'Buổi tập'); }
const activityIconMap: Record<string, typeof Activity> = { RUNNING: Footprints, CYCLING: Bike, WEIGHT_LIFTING: Dumbbell, WEIGHT_TRAINING: Dumbbell, YOGA: PersonStanding, SWIMMING: Waves, WALKING: Footprints, HIIT: Flame };
function activityIcon(type?: string | null) { return activityIconMap[(type ?? '').toUpperCase()] ?? HeartPulse; }
function workoutTitle(workout: Workout) { return workout.name?.trim() || workout.template?.name_vi?.trim() || workout.activity?.trim() || activityLabel(workout.activity_type); }
function waterTotal(entries: WaterLog[]) { return entries.reduce((sum, entry) => sum + Number(entry.effective_ml ?? entry.volume_ml ?? 0), 0); }

export function HomeScreen({ onOpenDiary, onOpenFoodSearch, onOpenSchedule, onOpenScan, onOpenAiPlan, onOpenWorkout, onOpenWorkoutLibrary, onOpenStats, onOpenNextMeal, onOpenNextWorkout, userName }: HomeScreenProps) {
  const { user, updateUser } = useAuth();
  const [date, setDate] = useState(dateKey());
  const [weightPromptVisible, setWeightPromptVisible] = useState(false);
  const [dashboard, setDashboard] = useState<DailyDashboard | null>(null);
  const [targets, setTargets] = useState<MacroTargets | null>(null);
  const [adherence, setAdherence] = useState<PlanAdherenceResponse | null>(null);
  const [meals, setMeals] = useState<DiaryMeal[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [waterAmount, setWaterAmount] = useState(0);
  const [waterHistory, setWaterHistory] = useState<WaterLog[]>([]);
  const [waterHistoryVisible, setWaterHistoryVisible] = useState(false);
  const [waterHistoryLoading, setWaterHistoryLoading] = useState(false);
  const [waterEntryVisible, setWaterEntryVisible] = useState(false);
  const [waterEntryError, setWaterEntryError] = useState<string | null>(null);
  const [waterAdding, setWaterAdding] = useState(false);
  const [waterFeedback, setWaterFeedback] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true); setError(false);
    const criticalResults = await Promise.allSettled([
      nutritionService.getDailyDashboard(date), nutritionService.getMacroTargets(), nutritionService.getActiveAdherence(date),
    ]);
    const [daily, macroTargets, planAdherence] = criticalResults;
    if (daily.status === 'fulfilled') setDashboard(daily.value);
    if (macroTargets.status === 'fulfilled') setTargets(macroTargets.value);
    if (planAdherence.status === 'fulfilled') {
      setAdherence(planAdherence.value);
      setWaterAmount(planAdherence.value.actual.water_ml ?? 0);
    }
    setError(criticalResults.every(result => result.status === 'rejected')); setLoading(false);
    const secondaryResults = await Promise.allSettled([
      nutritionService.searchHistory({ startDate: date, endDate: date }), workoutService.getWorkouts(date), wellnessService.getWater(date),
    ]);
    const [history, sessions, waterLogs] = secondaryResults;
    if (history.status === 'fulfilled') setMeals(history.value);
    if (sessions.status === 'fulfilled') setWorkouts(sessions.value);
    if (waterLogs.status === 'fulfilled') {
      const loggedWater = waterTotal(waterLogs.value);
      setWaterHistory(waterLogs.value);
      if (loggedWater > 0) setWaterAmount(loggedWater);
    }
  }, [date]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const syncDate = () => {
      const current = dateKey();
      setDate(previous => (previous === current ? previous : current));
    };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') syncDate();
    });
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    let active = true;
    hasHandledWeightPrompt(date, user?.id)
      .then(handled => {
        if (active && !handled) setWeightPromptVisible(true);
      })
      .catch(() => {
        if (active) setWeightPromptVisible(true);
      });
    return () => {
      active = false;
    };
  }, [date, user?.id]);

  const dismissWeightPrompt = useCallback(() => {
    setWeightPromptVisible(false);
    markWeightPromptHandled(date, user?.id).catch(() => undefined);
  }, [date, user?.id]);

  const handleSaveTodayWeight = useCallback(async (weightKg: number) => {
    await saveTodayWeight(weightKg);
    updateUser(current =>
      current
        ? { ...current, profile: { ...current.profile, current_weight_kg: weightKg } }
        : current,
    );
    await markWeightPromptHandled(date, user?.id);
    setWeightPromptVisible(false);
  }, [date, updateUser, user?.id]);

  const kcalTarget = targets?.daily_kcal_target ?? adherence?.planned.kcal ?? 1850;
  const kcalEaten = Math.round(dashboard?.total_kcal ?? adherence?.actual.kcal ?? meals.reduce((sum, meal) => sum + Number(meal.meal_kcal ?? 0), 0));
  const remaining = Math.max(0, kcalTarget - kcalEaten);
  const protein = dashboard?.protein_g ?? adherence?.actual.total_protein_g ?? 0;
  const carbs = dashboard?.carbs_g ?? adherence?.actual.total_carbs_g ?? 0;
  const fat = dashboard?.fat_g ?? adherence?.actual.total_fat_g ?? 0;
  const waterTarget = adherence?.actual.water_target_ml ?? 2000;
  const water = waterAmount;
  const nextMeal = adherence?.planned.meals?.[0];
  const nextWorkout = adherence?.planned.workout && !Array.isArray(adherence.planned.workout) ? adherence.planned.workout : null;
  const workoutMinutes = workouts.reduce((sum, item) => sum + Number(item.duration_minutes || 0), 0);
  const burnedKcal = workouts.reduce((sum, item) => sum + Number(item.burned_kcal || 0), 0);
  const hasData = kcalEaten > 0 || meals.length > 0 || workouts.length > 0 || Boolean(adherence);
  const dayTitle = useMemo(() => date === dateKey() ? 'Hôm nay' : dateLabel(date), [date]);
  const firstName = userName?.trim().split(/\s+/)[0] ?? 'bạn';
  const dailyMessage = useMemo(() => {
    const hour = new Date().getHours();
    const timeGreeting = hour < 12 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
    if (nextMeal) return { greeting: timeGreeting, suggestion: `${mealLabel(nextMeal.meal_type)} hôm nay ăn gì nhỉ?` };
    if (nextWorkout) return { greeting: timeGreeting, suggestion: `Sẵn sàng cho ${nextWorkout.activity ?? 'buổi tập'} chưa?` };
    if (water < waterTarget * 0.4) return { greeting: timeGreeting, suggestion: 'Uống thêm một ngụm nước nhé.' };
    if (kcalEaten > 0 || workouts.length > 0) return { greeting: timeGreeting, suggestion: 'Bạn đang giữ nhịp tốt — tiếp tục nhé.' };
    return { greeting: timeGreeting, suggestion: 'Hôm nay bạn muốn chăm sóc điều gì?' };
  }, [kcalEaten, nextMeal, nextWorkout, water, waterTarget, workouts.length]);
  const openWaterHistory = useCallback(async () => {
    setWaterHistoryVisible(true);
    setWaterHistoryLoading(true);
    try {
      const entries = await wellnessService.getWater(date);
      setWaterHistory(entries);
      const loggedWater = waterTotal(entries);
      if (loggedWater > 0) setWaterAmount(loggedWater);
    } catch {
      setWaterHistory([]);
    } finally {
      setWaterHistoryLoading(false);
    }
  }, [date]);
  const addWater = useCallback(async () => {
    if (waterAdding) return;
    if (water >= waterTarget) {
      setWaterFeedback({ text: 'Bạn đã đạt mục tiêu nước hôm nay.', tone: 'success' });
      return;
    }
    const previousWater = water;
    setWaterAdding(true);
    setWaterFeedback(null);
    setWaterAmount(value => Math.min(value + 250, waterTarget));
    try {
      await wellnessService.logWater({ volume_ml: 250, beverage_type: 'WATER', date });
      setWaterFeedback({ text: 'Đã thêm 250 ml nước.', tone: 'success' });
    } catch {
      setWaterAmount(previousWater);
      setWaterFeedback({ text: 'Không thể lưu. Kiểm tra mạng và thử lại.', tone: 'error' });
    } finally {
      setWaterAdding(false);
    }
  }, [date, water, waterAdding, waterTarget]);

  const addManualWater = useCallback(async (beverageType: WaterBeverageType, volumeMl: number) => {
    if (waterAdding) return;
    setWaterAdding(true);
    setWaterEntryError(null);
    try {
      const response = await wellnessService.logWater({
        volume_ml: volumeMl,
        beverage_type: beverageType,
        date,
      });
      setWaterAmount(value => value + response.entry.effective_ml);
      setWaterHistory(entries => [...entries, response.entry]);
      const beverageLabel = WATER_BEVERAGE_OPTIONS.find(option => option.value === beverageType)?.label ?? 'đồ uống';
      setWaterFeedback({
        text: `Đã ghi nhận ${volumeMl} ml ${beverageLabel.toLowerCase()}.`,
        tone: 'success',
      });
      setWaterEntryVisible(false);
    } catch (reason) {
      setWaterEntryError(reason instanceof Error ? reason.message : 'Không thể lưu. Kiểm tra mạng và thử lại.');
    } finally {
      setWaterAdding(false);
    }
  }, [date, waterAdding]);

  const previousWeight = user?.profile?.current_weight_kg ?? null;

  return (
    <>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}>
    <View style={styles.greetingBlock}><View style={styles.dateRow} accessibilityRole="text"><CalendarDays size={15} color={colors.primary} /><Text style={styles.dateText}>{dayTitle} · {dateLabel(date)}</Text></View><Text style={styles.greetingTitle}>{dailyMessage.greeting}, <Text style={styles.greetingName}>{firstName}</Text></Text><Text style={styles.greetingSuggestion}>{dailyMessage.suggestion}</Text></View>
    <View style={styles.featuredActions}>
      <Pressable accessibilityRole="button" accessibilityLabel="Quét món ăn bằng ảnh" onPress={onOpenScan} style={styles.featurePressable}>
        <View style={styles.scanHeroSurface}>
          <View style={styles.featureTileContent}><View style={styles.featureIconPrimary}><Camera size={21} color={colors.onPrimary} /></View><Text numberOfLines={1} style={styles.featureTitlePrimary}>Quét món ăn</Text><ChevronRight size={18} color={colors.onPrimary} /></View>
        </View>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Lên kế hoạch AI" onPress={onOpenAiPlan} style={styles.featurePressable}>
        <View style={styles.planHeroSurface}><View style={styles.featureTileContent}><View style={styles.featureIconSecondary}><CalendarDays size={20} color={colors.primary} /></View><Text numberOfLines={1} style={styles.featureTitleSecondary}>Kế hoạch AI</Text><ChevronRight size={18} color={colors.primary} /></View></View>
      </Pressable>
    </View>
    {error && !hasData ? <View style={styles.emptyCard}><Info size={22} color={colors.mutedText} /><Text style={styles.emptyTitle}>Chưa thể tải dữ liệu hôm nay</Text><Text style={styles.emptyText}>Kiểm tra kết nối rồi kéo xuống để thử lại.</Text></View> : null}
    <Pressable accessibilityLabel="Dinh dưỡng hôm nay" accessibilityRole="button" onPress={onOpenDiary} style={styles.energyCard}><View style={styles.cardHeader}><View><Text style={styles.cardTitle}>Dinh dưỡng hôm nay</Text><Text style={styles.cardSubtitle}>Tỷ trọng đạm · tinh bột · chất béo</Text></View><Text style={styles.remaining}>{remaining.toLocaleString('vi-VN')} kcal còn lại</Text></View><MacroChart protein={protein} carbs={carbs} fat={fat} targetProtein={targets?.target_protein_g} targetCarbs={targets?.target_carbs_g} targetFat={targets?.target_fat_g} /><View style={styles.energyMeta}><View style={styles.inlineIconText}><BarChart3 size={16} color={colors.primary} /><Text style={styles.bodyText}>{kcalEaten} kcal đã ăn / {Math.round(kcalTarget)} kcal</Text></View><View style={styles.inlineIconText}><Text style={styles.linkText}>Mở nhật ký</Text><ChevronRight size={16} color={colors.primary} /></View></View></Pressable>
    <View style={styles.waterCard}><View style={styles.cardHeader}><View style={styles.inlineIconText}><CircleCheck size={19} color={colors.primary} /><Text style={styles.cardTitle}>Nước hôm nay</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Xem lịch sử uống nước" onPress={openWaterHistory} style={styles.inlineIconText}><CalendarDays size={16} color={colors.primary} /><Text style={styles.linkText}>Lịch sử</Text></Pressable></View><View style={styles.waterNumbers}><View><Text style={styles.largeNumber}>{water.toLocaleString('vi-VN')} <Text style={styles.unit}>ml</Text></Text><Text style={styles.waterGoal}>Mục tiêu {waterTarget.toLocaleString('vi-VN')} ml</Text></View><Text style={styles.percent}>{Math.round((water / Math.max(1, waterTarget)) * 100)}%</Text></View><View style={styles.progressTrack} accessibilityLabel={`${water} trên ${waterTarget} ml`} accessibilityRole="progressbar"><View style={[styles.waterFill, { width: `${Math.min(100, (water / Math.max(1, waterTarget)) * 100)}%` }]} /></View><View style={styles.waterActions}><Pressable accessibilityLabel="Thêm 250 ml nước" accessibilityRole="button" disabled={waterAdding} onPress={() => { addWater(); }} style={[styles.primaryAction, waterAdding && styles.actionDisabled]}>{waterAdding ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <><CircleCheck size={17} color={colors.onPrimary} /><Text style={styles.primaryActionText}>250 ml nước</Text></>}</Pressable><Pressable accessibilityLabel="Thêm đồ uống thủ công" accessibilityRole="button" disabled={waterAdding} onPress={() => { setWaterEntryError(null); setWaterEntryVisible(true); }} style={styles.secondaryAction}><Info size={17} color={colors.primary} /><Text style={styles.linkText}>Thêm thủ công</Text></Pressable></View>{waterFeedback ? <View style={styles.waterFeedback}><CircleCheck size={15} color={waterFeedback.tone === 'success' ? colors.primary : colors.danger} /><Text style={[styles.waterFeedbackText, { color: waterFeedback.tone === 'success' ? colors.primary : colors.danger }]}>{waterFeedback.text}</Text></View> : null}</View>
    <WaterHistoryModal visible={waterHistoryVisible} date={date} entries={waterHistory} loading={waterHistoryLoading} onClose={() => setWaterHistoryVisible(false)} onOpenDiary={onOpenDiary} />
    <WaterEntryModal visible={waterEntryVisible} saving={waterAdding} error={waterEntryError} onClose={() => setWaterEntryVisible(false)} onClearError={() => setWaterEntryError(null)} onSubmit={addManualWater} />
    <SectionHeader title="Việc tiếp theo" action="Xem lịch trình" onPress={onOpenSchedule} />
    {nextMeal ? <Pressable accessibilityRole="button" accessibilityLabel="Bữa ăn tiếp theo" onPress={() => onOpenNextMeal(date)} style={styles.listCard}><BookOpen size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.eyebrow}>{mealLabel(nextMeal.meal_type)} · {nextMeal.scheduled_time ?? 'Theo kế hoạch'}</Text><Text style={styles.listTitle}>{nextMeal.suggestion ?? 'Bữa ăn trong kế hoạch'}</Text><Text style={styles.mutedText}>{nextMeal.weight_g ? `Tham chiếu: ${nextMeal.weight_g}g · ` : ''}{Math.round(nextMeal.kcal ?? nextMeal.estimated_kcal ?? 0)} kcal dự kiến</Text></View><ChevronRight size={18} color={colors.mutedText} /></Pressable> : <EmptyRow text="Chưa có bữa ăn tiếp theo trong kế hoạch." />}
    {nextWorkout ? <Pressable accessibilityRole="button" accessibilityLabel="Buổi tập tiếp theo" onPress={() => onOpenNextWorkout(date)} style={styles.listCard}><HeartPulse size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.eyebrow}>Tập luyện · {nextWorkout.scheduled_time ?? 'Theo kế hoạch'}</Text><Text style={styles.listTitle}>{nextWorkout.activity ?? 'Buổi tập'}</Text><Text style={styles.mutedText}>{nextWorkout.duration_minutes ?? 0} phút · {Math.round(nextWorkout.burned_kcal ?? 0)} kcal dự kiến</Text></View><ChevronRight size={18} color={colors.mutedText} /></Pressable> : null}
    <SectionHeader title="Tóm tắt ăn uống" trailing={`${kcalEaten.toLocaleString('vi-VN')} kcal`} />
    <View style={styles.summaryCard}>
      {meals.length ? meals.slice(0, 3).map((meal, index) => {
        const MealIcon = mealIcon(meal.meal_type);
        return (
          <View key={`${meal.id ?? meal.meal_type}-${index}`} style={[styles.summaryRow, index > 0 && styles.summaryRowBorder]}>
            <View style={styles.summaryIconTile}><MealIcon size={17} color={colors.primary} /></View>
            <View style={styles.summaryBody}>
              <View style={styles.summaryTopLine}>
                <Text style={styles.summaryTitle} numberOfLines={1}>{mealLabel(meal.meal_type)}</Text>
                <Text style={styles.summaryKcal}>{Math.round(meal.meal_kcal ?? 0).toLocaleString('vi-VN')} kcal</Text>
              </View>
              <Text style={styles.summaryDescription} numberOfLines={2}>{meal.summary?.trim()}</Text>
            </View>
          </View>
        );
      }) : (
        <View style={styles.summaryEmpty}>
          <View style={styles.summaryEmptyIcon}><Utensils size={17} color={colors.mutedText} /></View>
          <Text style={styles.mutedText}>Chưa ghi nhận bữa ăn nào.</Text>
        </View>
      )}
      <View style={styles.summaryActions}>
        <SummaryButton primary icon={Plus} label="Thêm món" onPress={onOpenFoodSearch} />
        <SummaryButton chevron label="Xem nhật ký" onPress={onOpenDiary} />
      </View>
    </View>
    <SectionHeader title="Tóm tắt tập luyện" trailing={`${workoutMinutes} phút · ${burnedKcal.toLocaleString('vi-VN')} kcal`} />
    <View style={styles.summaryCard}>
      {workouts.length ? workouts.slice(0, 3).map((workout, index) => {
        const WorkoutIcon = activityIcon(workout.activity_type);
        const kcal = Math.round(Number(workout.burned_kcal || 0));
        return (
          <View key={workout.id} style={[styles.summaryRow, index > 0 && styles.summaryRowBorder]}>
            <View style={styles.summaryIconTile}><WorkoutIcon size={17} color={colors.primary} /></View>
            <View style={styles.summaryBody}>
              <View style={styles.summaryTopLine}>
                <Text style={styles.summaryTitle} numberOfLines={1}>{workoutTitle(workout)}</Text>
                <View style={styles.actualBadge}><Text style={styles.actualBadgeText} numberOfLines={1}>Thực tế</Text></View>
              </View>
              <Text style={styles.summaryDescription}>{workout.duration_minutes ?? 0} phút{kcal > 0 ? ` · ${kcal.toLocaleString('vi-VN')} kcal` : ''}</Text>
            </View>
          </View>
        );
      }) : (
        <View style={styles.summaryEmpty}>
          <View style={styles.summaryEmptyIcon}><Dumbbell size={17} color={colors.mutedText} /></View>
          <Text style={styles.mutedText}>Chưa ghi nhận buổi tập nào.</Text>
        </View>
      )}
      <View style={styles.summaryActions}>
        <SummaryButton primary icon={Plus} label="Ghi buổi tập" onPress={onOpenWorkout} />
        <SummaryButton chevron icon={Library} label="Thư viện" accessibilityLabel="Mở thư viện bài tập" onPress={onOpenWorkoutLibrary} />
      </View>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="Thống kê sức khỏe" onPress={onOpenStats} style={styles.statsCard}><BarChart3 size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.listTitle}>Thống kê sức khỏe</Text><Text style={styles.mutedText}>Xem xu hướng 7 ngày, 30 ngày và BMI</Text></View><ChevronRight size={18} color={colors.primary} /></Pressable>
      </ScrollView>
      <WeightEntryModal
        description="Ghi lại cân nặng hôm nay để theo dõi tiến độ mỗi ngày."
        dismissLabel="Để sau"
        helperText={
          previousWeight
            ? `Lần gần nhất: ${formatWeightKg(previousWeight)} kg`
            : 'Bạn có thể bỏ qua và ghi sau trong Nhật ký.'
        }
        onRequestClose={dismissWeightPrompt}
        onSave={handleSaveTodayWeight}
        saveLabel="Lưu cân nặng"
        title="Hôm nay bạn đã cân thử chưa?"
        visible={weightPromptVisible}
      />
    </>
  );
}

function MacroChart({ protein, carbs, fat, targetProtein, targetCarbs, targetFat }: { protein: number; carbs: number; fat: number; targetProtein?: number; targetCarbs?: number; targetFat?: number }) {
  const actual = [{ label: 'Đạm', value: protein, color: colors.macroProtein }, { label: 'Tinh bột', value: carbs, color: colors.macroCarbs }, { label: 'Chất béo', value: fat, color: colors.macroFat }];
  const target = [{ label: 'Đạm', value: targetProtein ?? 0, color: colors.macroProtein }, { label: 'Tinh bột', value: targetCarbs ?? 0, color: colors.macroCarbs }, { label: 'Chất béo', value: targetFat ?? 0, color: colors.macroFat }];
  const useTarget = actual.every(item => item.value <= 0) && target.some(item => item.value > 0);
  const entries = useTarget ? target : actual;
  const total = entries.reduce((sum, item) => sum + item.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return <View style={styles.macroChart} accessibilityLabel={useTarget ? 'Tỷ trọng macro mục tiêu' : 'Tỷ trọng macro đã ghi nhận'} accessibilityRole="image"><View style={styles.donut}><Svg width={108} height={108} viewBox="0 0 108 108"><SvgCircle cx="54" cy="54" r={radius} stroke={colors.track} strokeWidth="12" fill="none" />{total > 0 ? entries.map(item => { const segment = circumference * (item.value / total); const currentOffset = offset; offset += segment; return <SvgCircle key={item.label} cx="54" cy="54" r={radius} stroke={item.color} strokeWidth="12" fill="none" strokeDasharray={`${segment} ${circumference - segment}`} strokeDashoffset={-currentOffset} transform="rotate(-90 54 54)" />; }) : null}</Svg><View style={styles.donutCenter}><Text style={styles.donutTotal}>{total ? `${Math.round(total)}g` : '—'}</Text><Text style={styles.donutLabel}>{useTarget ? 'mục tiêu' : 'ghi nhận'}</Text></View></View><View style={styles.macroLegend}>{entries.map(item => <View key={item.label} style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: item.color }]} /><Text style={styles.legendLabel}>{item.label}</Text><Text style={styles.legendValue}>{Math.round(item.value)}g</Text><Text style={styles.legendPercent}>{total ? `${Math.round((item.value / total) * 100)}%` : '—'}</Text></View>)}</View></View>;
}
function WaterHistoryModal({ visible, date, entries, loading, onClose, onOpenDiary }: { visible: boolean; date: string; entries: WaterLog[]; loading: boolean; onClose: () => void; onOpenDiary: () => void }) {
  const beverageLabels: Record<string, string> = { WATER: 'Nước lọc', SOUP: 'Canh', MILK: 'Sữa', TEA: 'Trà', COFFEE: 'Cà phê', ALCOHOL: 'Đồ uống có cồn' };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalBackdrop}><View style={styles.historySheet}><View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Lịch sử uống nước</Text><Text style={styles.modalSubtitle}>{dateLabel(date)}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch sử uống nước" onPress={onClose} style={styles.modalClose}><X size={20} color={colors.text} /></Pressable></View>{loading ? <View style={styles.modalState}><ActivityIndicator color={colors.primary} /><Text style={styles.mutedText}>Đang tải lịch sử...</Text></View> : entries.length ? <ScrollView style={styles.historyList}>{entries.map(entry => { const loggedAt = entry.logged_at ?? entry.created_at; return <View key={entry.id ?? `${entry.log_date}-${entry.volume_ml}-${entry.logged_at}`} style={styles.historyRow}><View style={styles.historyIcon}><CircleCheck size={17} color={colors.primary} /></View><View style={styles.historyBody}><Text style={styles.historyLabel}>{beverageLabels[entry.beverage_type ?? 'WATER'] ?? 'Đồ uống'}</Text><Text style={styles.mutedText}>{loggedAt ? new Date(loggedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Trong ngày'}</Text></View><Text style={styles.historyVolume}>{entry.volume_ml.toLocaleString('vi-VN')} ml</Text></View>; })}</ScrollView> : <View style={styles.modalState}><CircleCheck size={28} color={colors.mutedText} /><Text style={styles.emptyTitle}>Chưa có lần uống nào</Text><Text style={styles.emptyText}>Các lần bạn thêm nước hôm nay sẽ xuất hiện ở đây.</Text></View>}<View style={styles.modalActions}><Pressable accessibilityRole="button" onPress={onClose} style={styles.secondaryAction}><Text style={styles.linkText}>Đóng</Text></Pressable><Pressable accessibilityRole="button" onPress={() => { onClose(); onOpenDiary(); }} style={styles.primaryAction}><Text style={styles.primaryActionText}>Mở nhật ký đầy đủ</Text><ChevronRight size={17} color={colors.onPrimary} /></Pressable></View></View></View></Modal>;
}
// Pressable chỉ xử lý thao tác nhấn; nền, viền và bố cục nằm ở View bên trong.
function SummaryButton({ label, accessibilityLabel, icon: Icon, primary = false, chevron = false, onPress }: { label: string; accessibilityLabel?: string; icon?: typeof Activity; primary?: boolean; chevron?: boolean; onPress: () => void }) {
  const tint = primary ? colors.onPrimary : colors.primary;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={styles.actionSlot}>
      {({ pressed }) => (
        <View style={[styles.actionSurface, primary ? styles.actionPrimary : styles.actionSecondary, pressed && styles.pressed]}>
          {Icon ? <Icon size={16} color={tint} /> : null}
          <Text style={[styles.actionText, { color: tint }]} numberOfLines={1}>{label}</Text>
          {chevron ? <ChevronRight size={15} color={tint} /> : null}
        </View>
      )}
    </Pressable>
  );
}
function SectionHeader({ title, trailing, action, onPress }: { title: string; trailing?: string; action?: string; onPress?: () => void }) { return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Pressable accessibilityRole="button" onPress={onPress} style={styles.inlineIconText}><Text style={styles.linkText}>{action}</Text><ChevronRight size={16} color={colors.primary} /></Pressable> : trailing ? <View style={styles.sectionTrailingPill}><Text style={styles.sectionTrailingText}>{trailing}</Text></View> : null}</View>; }
function EmptyRow({ text }: { text: string }) { return <View style={styles.emptyRow}><Text style={styles.mutedText}>{text}</Text></View>; }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md }, greetingBlock: { paddingHorizontal: spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.xs, gap: spacing.xs }, greetingTitle: { ...typography.displayLgMobile, color: colors.text }, greetingName: { color: colors.primary }, greetingSuggestion: { ...typography.bodyMd, color: colors.mutedText },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, dateText: { ...typography.labelSm, color: colors.mutedText },
  featuredActions: { width: '100%', alignSelf: 'stretch', flexDirection: 'row', alignItems: 'stretch', justifyContent: 'space-between' }, featurePressable: { width: '49%', height: 60, borderRadius: radii.md, overflow: 'hidden' }, scanHeroSurface: { width: '100%', height: 60, paddingHorizontal: spacing.sm, borderRadius: radii.md, backgroundColor: '#226B4D', justifyContent: 'center' }, planHeroSurface: { width: '100%', height: 60, paddingHorizontal: spacing.sm, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#D0D8D1', justifyContent: 'center' }, featureTileContent: { width: '100%', flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, featureIconPrimary: { width: 32, height: 32, borderRadius: radii.sm, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }, featureIconSecondary: { width: 32, height: 32, borderRadius: radii.sm, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, featureTitlePrimary: { ...typography.labelLg, color: colors.onPrimary, flexShrink: 1 }, featureTitleSecondary: { ...typography.labelLg, color: colors.text, flexShrink: 1 },
  energyCard: { padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md }, waterCard: { padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md }, cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }, cardTitle: { ...typography.headlineMd, color: colors.text }, cardSubtitle: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs }, remaining: { ...typography.labelSm, color: colors.primary, textAlign: 'right', maxWidth: 100 }, progressTrack: { height: 8, borderRadius: 999, backgroundColor: colors.track, overflow: 'hidden' }, progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 }, waterFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 }, energyMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, inlineIconText: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, bodyText: { ...typography.bodySm, color: colors.text }, linkText: { ...typography.labelSm, color: colors.primary }, macroRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }, macro: { flex: 1, gap: spacing.xs }, macroValue: { ...typography.titleMd, color: colors.text }, waterNumbers: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }, largeNumber: { ...typography.headlineLg, color: colors.text }, unit: { ...typography.bodySm, color: colors.mutedText }, percent: { ...typography.labelLg, color: colors.primary }, waterActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, primaryAction: { minHeight: 44, flex: 1, borderRadius: radii.sm, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs }, primaryActionText: { ...typography.labelSm, color: colors.onPrimary }, secondaryAction: { minHeight: 44, paddingHorizontal: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm, gap: spacing.sm }, sectionTitle: { ...typography.headlineMd, color: colors.text, flexShrink: 1 }, sectionTrailingPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.round, backgroundColor: colors.primaryTint, flexShrink: 0 }, sectionTrailingText: { ...typography.labelSm, color: colors.primary, fontWeight: '600' }, listCard: { minHeight: 76, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, listBody: { flex: 1, gap: spacing.xs }, eyebrow: { ...typography.labelSm, color: colors.primary }, listTitle: { ...typography.titleMd, color: colors.text }, mutedText: { ...typography.bodySm, color: colors.mutedText }, summaryCard: { borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md, paddingVertical: 12 }, summaryRowBorder: { borderTopWidth: 1, borderTopColor: colors.border }, summaryIconTile: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, summaryBody: { flex: 1, minWidth: 0, gap: 2 }, summaryTopLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }, summaryTitle: { ...typography.labelLg, flex: 1, minWidth: 0, color: colors.text }, summaryDescription: { ...typography.bodySm, color: colors.mutedText }, summaryKcal: { ...typography.bodySm, fontWeight: '600', flexShrink: 0, color: colors.text }, actualBadge: { minHeight: 24, minWidth: 62, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radii.round, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center', flexShrink: 0 }, actualBadgeText: { ...typography.labelSm, color: colors.primary, fontWeight: '600', textAlign: 'center' }, summaryEmpty: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: spacing.md, paddingVertical: 14 }, summaryEmptyIcon: { width: 36, height: 36, borderRadius: 10, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' }, summaryActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingHorizontal: 12, paddingVertical: 10 }, actionSlot: { flex: 1, minWidth: 0 }, actionSurface: { minHeight: 44, paddingHorizontal: 6, borderRadius: radii.sm, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 }, actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary }, actionSecondary: { backgroundColor: colors.surface, borderColor: colors.border }, actionText: { ...typography.labelSm, fontWeight: '600', flexShrink: 1 }, pressed: { opacity: 0.65 }, statsCard: { minHeight: 72, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, emptyCard: { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm }, emptyTitle: { ...typography.titleMd, color: colors.text }, emptyText: { ...typography.bodySm, color: colors.mutedText, textAlign: 'center' }, emptyRow: { paddingVertical: spacing.md, alignItems: 'center' },
  macroLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  waterGoal: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs },
  energyChart: { gap: spacing.md, paddingVertical: spacing.xs }, chartSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }, chartValue: { ...typography.displayLgMobile, color: colors.text }, chartTarget: { alignItems: 'flex-end' }, chartTargetValue: { ...typography.headlineMd, color: colors.primary }, chartLabel: { ...typography.bodySm, color: colors.mutedText }, chartPlot: { height: 116, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.xl }, chartColumn: { height: 116, alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs }, chartBar: { width: 44, borderRadius: radii.sm }, chartBarPrimary: { backgroundColor: colors.primary }, chartBarMuted: { backgroundColor: colors.track }, chartColumnLabel: { ...typography.labelSm, color: colors.mutedText },
  macroChart: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs }, donut: { width: 108, height: 108, alignItems: 'center', justifyContent: 'center' }, donutCenter: { position: 'absolute', alignItems: 'center' }, donutTotal: { ...typography.titleMd, color: colors.text }, donutLabel: { ...typography.labelSm, color: colors.mutedText }, macroLegend: { flex: 1, gap: spacing.sm }, legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, legendDot: { width: 9, height: 9, borderRadius: 999 }, legendLabel: { ...typography.bodySm, color: colors.text, flex: 1 }, legendValue: { ...typography.labelSm, color: colors.text }, legendPercent: { ...typography.labelSm, color: colors.mutedText, width: 34, textAlign: 'right' },
  quickActionPressed: { opacity: 0.55 }, quickActionDisabled: { opacity: 0.65 }, actionDisabled: { opacity: 0.7 }, waterFeedback: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, waterFeedbackText: { ...typography.bodySm },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20, 30, 25, 0.35)', justifyContent: 'flex-end' }, historySheet: { maxHeight: '78%', padding: spacing.md, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg, backgroundColor: colors.surface, gap: spacing.md }, modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, modalTitle: { ...typography.headlineMd, color: colors.text }, modalSubtitle: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs }, modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }, historyList: { maxHeight: 300 }, historyRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border }, historyIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }, historyBody: { flex: 1 }, historyLabel: { ...typography.titleMd, color: colors.text }, historyVolume: { ...typography.labelLg, color: colors.text }, modalState: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }, modalActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
