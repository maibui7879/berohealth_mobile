import { BarChart3, BookOpen, CalendarDays, ChevronLeft, ChevronRight, CircleCheck, HeartPulse, Info, X } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { colors, radii, spacing, typography } from '../../../components';
import { nutritionService, type DailyDashboard, type DiaryMeal, type MacroTargets, type PlanAdherenceResponse } from '../../../core/services/nutrition.service';
import { wellnessService, type WaterLog } from '../../../core/services/wellness.service';
import { workoutService, type Workout } from '../../../core/services/workout.service';

type HomeScreenProps = { onOpenDiary: () => void; onOpenSchedule: () => void; onOpenScan: () => void; onOpenWorkout: () => void; onOpenChat: () => void; userName?: string | null };

function dateKey(value = new Date()) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`; }
function dateLabel(value: string) { const date = new Date(`${value}T00:00:00`); return `${date.getDate()}/${date.getMonth() + 1}`; }
function mealLabel(type?: string | null) { return ({ BREAKFAST: 'Bữa sáng', LUNCH: 'Bữa trưa', DINNER: 'Bữa tối', SNACK: 'Bữa phụ' })[type ?? ''] ?? 'Bữa ăn'; }

export function HomeScreen({ onOpenDiary, onOpenSchedule, onOpenScan, onOpenWorkout, onOpenChat, userName }: HomeScreenProps) {
  const [date] = useState(dateKey());
  const [dashboard, setDashboard] = useState<DailyDashboard | null>(null);
  const [targets, setTargets] = useState<MacroTargets | null>(null);
  const [adherence, setAdherence] = useState<PlanAdherenceResponse | null>(null);
  const [meals, setMeals] = useState<DiaryMeal[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [waterAmount, setWaterAmount] = useState(0);
  const [waterHistory, setWaterHistory] = useState<WaterLog[]>([]);
  const [waterHistoryVisible, setWaterHistoryVisible] = useState(false);
  const [waterHistoryLoading, setWaterHistoryLoading] = useState(false);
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
      nutritionService.searchHistory({ startDate: date, endDate: date }), workoutService.getWorkouts(date),
    ]);
    const [history, sessions] = secondaryResults;
    if (history.status === 'fulfilled') setMeals(history.value);
    if (sessions.status === 'fulfilled') setWorkouts(sessions.value);
  }, [date]);
  useEffect(() => { load(); }, [load]);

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
      setWaterHistory(await wellnessService.getWater(date));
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

  return <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.primary} />}>
    <View style={styles.greetingBlock}><View style={styles.dateRow} accessibilityRole="text"><CalendarDays size={15} color={colors.primary} /><Text style={styles.dateText}>{dayTitle} · {dateLabel(date)}</Text></View><Text style={styles.greetingTitle}>{dailyMessage.greeting}, <Text style={styles.greetingName}>{firstName}</Text></Text><Text style={styles.greetingSuggestion}>{dailyMessage.suggestion}</Text></View>
    {error && !hasData ? <View style={styles.emptyCard}><Info size={22} color={colors.mutedText} /><Text style={styles.emptyTitle}>Chưa thể tải dữ liệu hôm nay</Text><Text style={styles.emptyText}>Kiểm tra kết nối rồi kéo xuống để thử lại.</Text></View> : null}
    <Pressable accessibilityLabel="Dinh dưỡng hôm nay" accessibilityRole="button" onPress={onOpenDiary} style={styles.energyCard}><View style={styles.cardHeader}><View><Text style={styles.cardTitle}>Dinh dưỡng hôm nay</Text><Text style={styles.cardSubtitle}>Tỷ trọng đạm · tinh bột · chất béo</Text></View><Text style={styles.remaining}>{remaining.toLocaleString('vi-VN')} kcal còn lại</Text></View><MacroChart protein={protein} carbs={carbs} fat={fat} targetProtein={targets?.target_protein_g} targetCarbs={targets?.target_carbs_g} targetFat={targets?.target_fat_g} /><View style={styles.energyMeta}><View style={styles.inlineIconText}><BarChart3 size={16} color={colors.primary} /><Text style={styles.bodyText}>{kcalEaten} kcal đã ăn / {Math.round(kcalTarget)} kcal</Text></View><View style={styles.inlineIconText}><Text style={styles.linkText}>Mở nhật ký</Text><ChevronRight size={16} color={colors.primary} /></View></View></Pressable>
    <QuickActions onAddWater={() => { addWater(); }} waterAdding={waterAdding} onOpenDiary={onOpenDiary} onOpenSchedule={onOpenSchedule} onOpenScan={onOpenScan} onOpenChat={onOpenChat} />
    <View style={styles.waterCard}><View style={styles.cardHeader}><View style={styles.inlineIconText}><CircleCheck size={19} color={colors.primary} /><Text style={styles.cardTitle}>Nước hôm nay</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Xem lịch sử uống nước" onPress={openWaterHistory} style={styles.inlineIconText}><CalendarDays size={16} color={colors.primary} /><Text style={styles.linkText}>Lịch sử</Text></Pressable></View><View style={styles.waterNumbers}><View><Text style={styles.largeNumber}>{water.toLocaleString('vi-VN')} <Text style={styles.unit}>ml</Text></Text><Text style={styles.waterGoal}>Mục tiêu {waterTarget.toLocaleString('vi-VN')} ml</Text></View><Text style={styles.percent}>{Math.round((water / Math.max(1, waterTarget)) * 100)}%</Text></View><View style={styles.progressTrack} accessibilityLabel={`${water} trên ${waterTarget} ml`} accessibilityRole="progressbar"><View style={[styles.waterFill, { width: `${Math.min(100, (water / Math.max(1, waterTarget)) * 100)}%` }]} /></View><View style={styles.waterActions}><Pressable accessibilityLabel="Thêm 250 ml nước" accessibilityRole="button" disabled={waterAdding} onPress={() => { addWater(); }} style={[styles.primaryAction, waterAdding && styles.actionDisabled]}>{waterAdding ? <ActivityIndicator size="small" color={colors.onPrimary} /> : <><CircleCheck size={17} color={colors.onPrimary} /><Text style={styles.primaryActionText}>250 ml nước</Text></>}</Pressable><Pressable accessibilityLabel="Thêm đồ uống khác" accessibilityRole="button" onPress={onOpenScan} style={styles.secondaryAction}><Info size={17} color={colors.primary} /><Text style={styles.linkText}>Thêm đồ uống</Text></Pressable></View>{waterFeedback ? <View style={styles.waterFeedback}><CircleCheck size={15} color={waterFeedback.tone === 'success' ? colors.primary : colors.danger} /><Text style={[styles.waterFeedbackText, { color: waterFeedback.tone === 'success' ? colors.primary : colors.danger }]}>{waterFeedback.text}</Text></View> : null}</View>
    <WaterHistoryModal visible={waterHistoryVisible} date={date} entries={waterHistory} loading={waterHistoryLoading} onClose={() => setWaterHistoryVisible(false)} onOpenDiary={onOpenDiary} />
    <SectionHeader title="Việc tiếp theo" action="Xem lịch trình" onPress={onOpenSchedule} />
    {nextMeal ? <Pressable accessibilityRole="button" accessibilityLabel="Bữa ăn tiếp theo" onPress={onOpenSchedule} style={styles.listCard}><BookOpen size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.eyebrow}>{mealLabel(nextMeal.meal_type)} · {nextMeal.scheduled_time ?? 'Theo kế hoạch'}</Text><Text style={styles.listTitle}>{nextMeal.suggestion ?? 'Bữa ăn trong kế hoạch'}</Text><Text style={styles.mutedText}>{nextMeal.weight_g ? `Tham chiếu: ${nextMeal.weight_g}g · ` : ''}{Math.round(nextMeal.kcal ?? nextMeal.estimated_kcal ?? 0)} kcal dự kiến</Text></View><ChevronRight size={18} color={colors.mutedText} /></Pressable> : <EmptyRow text="Chưa có bữa ăn tiếp theo trong kế hoạch." />}
    {nextWorkout ? <Pressable accessibilityRole="button" accessibilityLabel="Buổi tập tiếp theo" onPress={onOpenWorkout} style={styles.listCard}><HeartPulse size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.eyebrow}>Tập luyện · {nextWorkout.scheduled_time ?? 'Theo kế hoạch'}</Text><Text style={styles.listTitle}>{nextWorkout.activity ?? 'Buổi tập'}</Text><Text style={styles.mutedText}>{nextWorkout.duration_minutes ?? 0} phút · {Math.round(nextWorkout.burned_kcal ?? 0)} kcal dự kiến</Text></View><ChevronRight size={18} color={colors.mutedText} /></Pressable> : null}
    <SectionHeader title="Tóm tắt ăn uống" trailing={`${kcalEaten} kcal`} /><View style={styles.summaryCard}>{meals.length ? meals.slice(0, 3).map((meal, index) => <View key={`${meal.id ?? meal.meal_type}-${index}`} style={styles.summaryRow}><Text style={styles.bodyText}>{mealLabel(meal.meal_type)} · {meal.summary ?? 'Đã ghi nhận'}</Text><Text style={styles.bodyText}>{Math.round(meal.meal_kcal ?? 0)} kcal</Text></View>) : <Text style={styles.mutedText}>Chưa ghi nhận bữa ăn nào.</Text>}<View style={styles.actionRow}><Pressable accessibilityRole="button" accessibilityLabel="Thêm món" onPress={onOpenDiary} style={styles.textAction}><Text style={styles.linkText}>+ Thêm món</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Xem nhật ký" onPress={onOpenDiary} style={styles.textAction}><Text style={styles.linkText}>Xem nhật ký</Text><ChevronRight size={16} color={colors.primary} /></Pressable></View></View>
    <SectionHeader title="Tóm tắt tập luyện" trailing={`${workoutMinutes} phút · ${burnedKcal} kcal`} /><View style={styles.summaryCard}>{workouts.length ? workouts.slice(0, 3).map(workout => <View key={workout.id} style={styles.summaryRow}><Text style={styles.bodyText}>{workout.activity_type} ({workout.duration_minutes}p)</Text><Text style={styles.mutedText}>Thực tế</Text></View>) : <Text style={styles.mutedText}>Chưa ghi nhận buổi tập nào.</Text>}<View style={styles.actionRow}><Pressable accessibilityRole="button" accessibilityLabel="Ghi buổi tập" onPress={onOpenWorkout} style={styles.textAction}><Text style={styles.linkText}>+ Ghi buổi tập</Text></Pressable><Pressable accessibilityRole="button" accessibilityLabel="Mở thư viện bài tập" onPress={onOpenWorkout} style={styles.textAction}><Text style={styles.linkText}>Thư viện</Text><ChevronRight size={16} color={colors.primary} /></Pressable></View></View>
    <Pressable accessibilityRole="button" accessibilityLabel="Thống kê sức khỏe" onPress={onOpenDiary} style={styles.statsCard}><BarChart3 size={20} color={colors.primary} /><View style={styles.listBody}><Text style={styles.listTitle}>Thống kê sức khỏe</Text><Text style={styles.mutedText}>Xem xu hướng 7 ngày, 30 ngày và BMI</Text></View><ChevronRight size={18} color={colors.primary} /></Pressable>
  </ScrollView>;
}

function MacroChart({ protein, carbs, fat, targetProtein, targetCarbs, targetFat }: { protein: number; carbs: number; fat: number; targetProtein?: number; targetCarbs?: number; targetFat?: number }) {
  const actual = [{ label: 'Đạm', value: protein, color: '#226B4D' }, { label: 'Tinh bột', value: carbs, color: '#D68B32' }, { label: 'Chất béo', value: fat, color: '#6B78B8' }];
  const target = [{ label: 'Đạm', value: targetProtein ?? 0, color: '#226B4D' }, { label: 'Tinh bột', value: targetCarbs ?? 0, color: '#D68B32' }, { label: 'Chất béo', value: targetFat ?? 0, color: '#6B78B8' }];
  const useTarget = actual.every(item => item.value <= 0) && target.some(item => item.value > 0);
  const entries = useTarget ? target : actual;
  const total = entries.reduce((sum, item) => sum + item.value, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  return <View style={styles.macroChart} accessibilityLabel={useTarget ? 'Tỷ trọng macro mục tiêu' : 'Tỷ trọng macro đã ghi nhận'} accessibilityRole="image"><View style={styles.donut}><Svg width={108} height={108} viewBox="0 0 108 108"><SvgCircle cx="54" cy="54" r={radius} stroke={colors.track} strokeWidth="12" fill="none" />{total > 0 ? entries.map(item => { const segment = circumference * (item.value / total); const currentOffset = offset; offset += segment; return <SvgCircle key={item.label} cx="54" cy="54" r={radius} stroke={item.color} strokeWidth="12" fill="none" strokeDasharray={`${segment} ${circumference - segment}`} strokeDashoffset={-currentOffset} transform="rotate(-90 54 54)" />; }) : null}</Svg><View style={styles.donutCenter}><Text style={styles.donutTotal}>{total ? `${Math.round(total)}g` : '—'}</Text><Text style={styles.donutLabel}>{useTarget ? 'mục tiêu' : 'đã ghi nhận'}</Text></View></View><View style={styles.macroLegend}>{entries.map(item => <View key={item.label} style={styles.legendRow}><View style={[styles.legendDot, { backgroundColor: item.color }]} /><Text style={styles.legendLabel}>{item.label}</Text><Text style={styles.legendValue}>{Math.round(item.value)}g</Text><Text style={styles.legendPercent}>{total ? `${Math.round((item.value / total) * 100)}%` : '—'}</Text></View>)}</View></View>;
}
function WaterHistoryModal({ visible, date, entries, loading, onClose, onOpenDiary }: { visible: boolean; date: string; entries: WaterLog[]; loading: boolean; onClose: () => void; onOpenDiary: () => void }) {
  const beverageLabels: Record<string, string> = { WATER: 'Nước lọc', SOUP: 'Canh', MILK: 'Sữa', TEA: 'Trà', COFFEE: 'Cà phê', ALCOHOL: 'Đồ uống có cồn' };
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}><View style={styles.modalBackdrop}><View style={styles.historySheet}><View style={styles.modalHeader}><View><Text style={styles.modalTitle}>Lịch sử uống nước</Text><Text style={styles.modalSubtitle}>{dateLabel(date)}</Text></View><Pressable accessibilityRole="button" accessibilityLabel="Đóng lịch sử uống nước" onPress={onClose} style={styles.modalClose}><X size={20} color={colors.text} /></Pressable></View>{loading ? <View style={styles.modalState}><ActivityIndicator color={colors.primary} /><Text style={styles.mutedText}>Đang tải lịch sử...</Text></View> : entries.length ? <ScrollView style={styles.historyList}>{entries.map(entry => <View key={entry.id ?? `${entry.log_date}-${entry.volume_ml}-${entry.logged_at}`} style={styles.historyRow}><View style={styles.historyIcon}><CircleCheck size={17} color={colors.primary} /></View><View style={styles.historyBody}><Text style={styles.historyLabel}>{beverageLabels[entry.beverage_type ?? 'WATER'] ?? 'Đồ uống'}</Text><Text style={styles.mutedText}>{entry.logged_at ? new Date(entry.logged_at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : 'Trong ngày'}</Text></View><Text style={styles.historyVolume}>{entry.volume_ml.toLocaleString('vi-VN')} ml</Text></View>)}</ScrollView> : <View style={styles.modalState}><CircleCheck size={28} color={colors.mutedText} /><Text style={styles.emptyTitle}>Chưa có lần uống nào</Text><Text style={styles.emptyText}>Các lần bạn thêm nước hôm nay sẽ xuất hiện ở đây.</Text></View>}<View style={styles.modalActions}><Pressable accessibilityRole="button" onPress={onClose} style={styles.secondaryAction}><Text style={styles.linkText}>Đóng</Text></Pressable><Pressable accessibilityRole="button" onPress={() => { onClose(); onOpenDiary(); }} style={styles.primaryAction}><Text style={styles.primaryActionText}>Mở nhật ký đầy đủ</Text><ChevronRight size={17} color={colors.onPrimary} /></Pressable></View></View></View></Modal>;
}
function QuickActions({ onAddWater, waterAdding, onOpenDiary, onOpenSchedule, onOpenScan, onOpenChat }: { onAddWater: () => void; waterAdding: boolean; onOpenDiary: () => void; onOpenSchedule: () => void; onOpenScan: () => void; onOpenChat: () => void }) {
  const [page, setPage] = useState(0);
  const actions = [
    { label: 'Thêm nước', icon: CircleCheck, onPress: onAddWater },
    { label: 'Nhật ký', icon: BookOpen, onPress: onOpenDiary },
    { label: 'Kế hoạch', icon: CalendarDays, onPress: onOpenSchedule },
    { label: 'Tra cứu', icon: BarChart3, onPress: onOpenScan },
    { label: 'Chat AI', icon: HeartPulse, onPress: onOpenChat },
    { label: 'Thống kê', icon: BarChart3, onPress: onOpenDiary },
  ];
  const pages = [actions.slice(0, 4), actions.slice(4)];
  const lastPage = pages.length - 1;
  const movePage = (nextPage: number) => {
    const boundedPage = Math.max(0, Math.min(lastPage, nextPage));
    setPage(boundedPage);
  };
  const visibleActions = pages[page] ?? pages[0];
  return <View style={styles.quickSection}><Text style={styles.quickTitle}>Truy cập nhanh</Text><View style={styles.quickViewport}><View style={styles.quickPage}>{visibleActions.map(({ label, icon: Icon, onPress }) => { const isAddingWater = label === 'Thêm nước' && waterAdding; return <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} disabled={isAddingWater} onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed, isAddingWater && styles.quickActionDisabled]}><View style={styles.quickIcon}>{isAddingWater ? <ActivityIndicator size="small" color={colors.primary} /> : <Icon size={28} color={colors.primary} />}</View><Text style={styles.quickLabel}>{label}</Text></Pressable>; })}{visibleActions.length < 4 ? Array.from({ length: 4 - visibleActions.length }).map((_, index) => <View key={`quick-spacer-${page}-${index}`} style={styles.quickAction} />) : null}</View>{page > 0 ? <><View pointerEvents="none" style={styles.quickFadeLeft} /><Pressable accessibilityRole="button" accessibilityLabel="Xem shortcut trước" onPress={() => movePage(page - 1)} style={[styles.quickArrow, styles.quickArrowLeft]}><ChevronLeft size={18} color={colors.text} /></Pressable></> : null}{page < lastPage ? <><View pointerEvents="none" style={styles.quickFadeRight} /><Pressable accessibilityRole="button" accessibilityLabel="Xem thêm shortcut" onPress={() => movePage(page + 1)} style={[styles.quickArrow, styles.quickArrowRight]}><ChevronRight size={18} color={colors.text} /></Pressable></> : null}</View></View>;
}
function SectionHeader({ title, trailing, action, onPress }: { title: string; trailing?: string; action?: string; onPress?: () => void }) { return <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>{title}</Text>{action ? <Pressable accessibilityRole="button" onPress={onPress} style={styles.inlineIconText}><Text style={styles.linkText}>{action}</Text><ChevronRight size={16} color={colors.primary} /></Pressable> : <Text style={styles.bodyText}>{trailing}</Text>}</View>; }
function EmptyRow({ text }: { text: string }) { return <View style={styles.emptyRow}><Text style={styles.mutedText}>{text}</Text></View>; }

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md }, greetingBlock: { paddingHorizontal: spacing.xs, paddingTop: spacing.sm, paddingBottom: spacing.xs, gap: spacing.xs }, greetingTitle: { ...typography.displayLgMobile, color: colors.text }, greetingName: { color: colors.primary }, greetingSuggestion: { ...typography.bodyMd, color: colors.mutedText },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, dateText: { ...typography.labelSm, color: colors.mutedText },
  energyCard: { padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md }, waterCard: { padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md }, cardHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.sm }, cardTitle: { ...typography.headlineMd, color: colors.text }, cardSubtitle: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs }, remaining: { ...typography.labelSm, color: colors.primary, textAlign: 'right', maxWidth: 100 }, progressTrack: { height: 8, borderRadius: 999, backgroundColor: colors.track, overflow: 'hidden' }, progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 }, waterFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 999 }, energyMeta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, inlineIconText: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, bodyText: { ...typography.bodySm, color: colors.text }, linkText: { ...typography.labelSm, color: colors.primary }, macroRow: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm }, macro: { flex: 1, gap: spacing.xs }, macroValue: { ...typography.titleMd, color: colors.text }, waterNumbers: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }, largeNumber: { ...typography.headlineLg, color: colors.text }, unit: { ...typography.bodySm, color: colors.mutedText }, percent: { ...typography.labelLg, color: colors.primary }, waterActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, primaryAction: { minHeight: 44, flex: 1, borderRadius: radii.sm, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs }, primaryActionText: { ...typography.labelSm, color: colors.onPrimary }, secondaryAction: { minHeight: 44, paddingHorizontal: spacing.sm, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.sm }, sectionTitle: { ...typography.headlineMd, color: colors.text }, listCard: { minHeight: 76, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, listBody: { flex: 1, gap: spacing.xs }, eyebrow: { ...typography.labelSm, color: colors.primary }, listTitle: { ...typography.titleMd, color: colors.text }, mutedText: { ...typography.bodySm, color: colors.mutedText }, summaryCard: { padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.sm }, summaryRow: { minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }, actionRow: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm, flexDirection: 'row', justifyContent: 'space-between' }, textAction: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, statsCard: { minHeight: 72, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, emptyCard: { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm }, emptyTitle: { ...typography.titleMd, color: colors.text }, emptyText: { ...typography.bodySm, color: colors.mutedText, textAlign: 'center' }, emptyRow: { paddingVertical: spacing.md, alignItems: 'center' },
  macroLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  waterGoal: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs },
  energyChart: { gap: spacing.md, paddingVertical: spacing.xs }, chartSummary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }, chartValue: { ...typography.displayLgMobile, color: colors.text }, chartTarget: { alignItems: 'flex-end' }, chartTargetValue: { ...typography.headlineMd, color: colors.primary }, chartLabel: { ...typography.bodySm, color: colors.mutedText }, chartPlot: { height: 116, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: spacing.xl }, chartColumn: { height: 116, alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs }, chartBar: { width: 44, borderRadius: radii.sm }, chartBarPrimary: { backgroundColor: colors.primary }, chartBarMuted: { backgroundColor: colors.track }, chartColumnLabel: { ...typography.labelSm, color: colors.mutedText },
  macroChart: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: spacing.xs }, donut: { width: 108, height: 108, alignItems: 'center', justifyContent: 'center' }, donutCenter: { position: 'absolute', alignItems: 'center' }, donutTotal: { ...typography.titleMd, color: colors.text }, donutLabel: { ...typography.labelSm, color: colors.mutedText }, macroLegend: { flex: 1, gap: spacing.sm }, legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, legendDot: { width: 9, height: 9, borderRadius: 999 }, legendLabel: { ...typography.bodySm, color: colors.text, flex: 1 }, legendValue: { ...typography.labelSm, color: colors.text }, legendPercent: { ...typography.labelSm, color: colors.mutedText, width: 34, textAlign: 'right' },
  quickSection: { gap: spacing.sm, paddingTop: spacing.xs, width: '100%' }, quickTitle: { ...typography.labelLg, color: colors.mutedText }, quickViewport: { position: 'relative', width: '100%', alignSelf: 'stretch', overflow: 'hidden' }, quickPage: { width: '100%', alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between' }, quickAction: { flex: 1, minWidth: 0, minHeight: 72, alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm }, quickIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }, quickLabel: { ...typography.labelSm, color: colors.text, textAlign: 'center', width: '100%', flexShrink: 1 }, quickFadeLeft: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 34, backgroundColor: colors.background, opacity: 0.9, zIndex: 2 }, quickFadeRight: { position: 'absolute', right: 0, top: 0, bottom: 0, width: 34, backgroundColor: colors.background, opacity: 0.9, zIndex: 2 }, quickArrow: { position: 'absolute', top: 22, width: 28, height: 28, borderRadius: radii.round, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', zIndex: 3, elevation: 2 }, quickArrowLeft: { left: 2 }, quickArrowRight: { right: 2 },
  quickActionPressed: { opacity: 0.55 }, quickActionDisabled: { opacity: 0.65 }, actionDisabled: { opacity: 0.7 }, waterFeedback: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, waterFeedbackText: { ...typography.bodySm },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(20, 30, 25, 0.35)', justifyContent: 'flex-end' }, historySheet: { maxHeight: '78%', padding: spacing.md, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg, backgroundColor: colors.surface, gap: spacing.md }, modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, modalTitle: { ...typography.headlineMd, color: colors.text }, modalSubtitle: { ...typography.bodySm, color: colors.mutedText, marginTop: spacing.xs }, modalClose: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }, historyList: { maxHeight: 300 }, historyRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border }, historyIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }, historyBody: { flex: 1 }, historyLabel: { ...typography.titleMd, color: colors.text }, historyVolume: { ...typography.labelLg, color: colors.text }, modalState: { minHeight: 180, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }, modalActions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
