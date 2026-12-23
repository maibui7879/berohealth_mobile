import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import { colors, radii, spacing, typography } from '../../../components';
import { wellnessService, type DailyWellnessStat, type WellnessStats } from '../../../core/services/wellness.service';

type Range = 7 | 30;

function isoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function getRangeStart(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days + 1);
  return isoDate(date);
}

function formatDay(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? '—' : String(date.getDate());
}

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? value : `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

function numberOrZero(value: unknown) {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export function StatisticsScreen({ onOpenDiary }: { onOpenDiary: () => void }) {
  const [range, setRange] = useState<Range>(7);
  const [stats, setStats] = useState<WellnessStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await wellnessService.getStats({
        start_date: getRangeStart(range),
        end_date: isoDate(new Date()),
      });
      setStats(result);
    } catch {
      setStats(null);
      setError('Không tải được thống kê. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => { load(); }, [load]);

  const days = useMemo<DailyWellnessStat[]>(() => {
    const source = Array.isArray(stats?.days) ? stats.days : [];
    return source.slice(-range);
  }, [range, stats?.days]);
  const maxKcal = Math.max(1, ...days.map(day => Math.max(numberOrZero(day.kcal_in), numberOrZero(day.kcal_out))));
  const avgIn = days.length ? Math.round(days.reduce((sum, day) => sum + numberOrZero(day.kcal_in), 0) / days.length) : 0;
  const avgOut = days.length ? Math.round(days.reduce((sum, day) => sum + numberOrZero(day.kcal_out), 0) / days.length) : 0;
  const avgWater = days.length ? Math.round(days.reduce((sum, day) => sum + numberOrZero(day.water_ml), 0) / days.length) : 0;
  const weights = days.map(day => numberOrZero(day.weight_kg)).filter(value => value > 0);
  const latestWeight = weights.at(-1);
  const weightDelta = weights.length > 1 ? weights[weights.length - 1] - weights[0] : null;
  const latestBmi = days.map(day => numberOrZero(day.bmi)).filter(value => value > 0).at(-1);
  const hasData = days.some(day => numberOrZero(day.kcal_in) > 0 || numberOrZero(day.kcal_out) > 0 || numberOrZero(day.water_ml) > 0 || Boolean(day.weight_kg));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.rangeTabs} accessibilityRole="tablist">
        {[7, 30].map(value => (
          <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: range === value }} onPress={() => setRange(value as Range)} style={[styles.rangeTab, range === value && styles.rangeTabActive]}>
            <Text style={[styles.rangeText, range === value && styles.rangeTextActive]}>{value} ngày</Text>
          </Pressable>
        ))}
        <View style={styles.rangeTab}><Text style={styles.rangeText}>Khoảng ngày</Text></View>
      </View>

      {loading ? <View style={styles.stateCard}><ActivityIndicator color={colors.primary} /><Text style={styles.muted}>Đang tải thống kê...</Text></View> : error ? <View style={styles.stateCard}><Text style={styles.error}>{error}</Text><Pressable onPress={load} style={styles.retry}><Text style={styles.link}>↻  Thử lại</Text></Pressable></View> : !hasData ? <View style={styles.stateCard}><Text style={styles.title}>Chưa có dữ liệu</Text><Text style={styles.muted}>Hãy ghi nhận bữa ăn, nước uống hoặc buổi tập để xem xu hướng.</Text></View> : null}

      {!loading && !error ? <>
        <View style={styles.card}>
          <View style={styles.cardHeader}><View><Text style={styles.title}>Calo ăn và calo tập</Text><Text style={styles.muted}>{days.length ? `${formatDate(days[0].date)} – ${formatDate(days.at(-1)?.date ?? days[0].date)}` : 'Chưa có dữ liệu'}</Text></View><View style={styles.legend}><Text style={styles.legendIn}>● Ăn</Text><Text style={styles.legendOut}>● Tập</Text></View></View>
          <View style={styles.chart}>{days.map(day => <View key={day.date} style={styles.dayColumn}><View style={styles.bars}><View style={[styles.bar, styles.barIn, { height: Math.max(4, 104 * numberOrZero(day.kcal_in) / maxKcal) }]} /><View style={[styles.bar, styles.barOut, { height: Math.max(4, 104 * numberOrZero(day.kcal_out) / maxKcal) }]} /></View><Text style={styles.dayLabel}>{formatDay(day.date)}</Text></View>)}</View>
          <View style={styles.selectedDay}><View><Text style={styles.smallStrong}>{days.length ? `Ngày ${formatDate(days.at(-1)?.date ?? '')}` : 'Chưa có dữ liệu'}</Text><Text style={styles.muted}>{Math.round(numberOrZero(days.at(-1)?.kcal_in))} kcal ăn · {Math.round(numberOrZero(days.at(-1)?.kcal_out))} kcal tập · {Math.round(numberOrZero(days.at(-1)?.water_ml)).toLocaleString('vi-VN')} ml nước</Text></View><Pressable onPress={onOpenDiary} style={styles.openDiary}><Text style={styles.link}>Nhật ký ngày</Text><ArrowUpRight size={14} color={colors.primary} /></Pressable></View>
        </View>

        <View style={styles.metricGrid}><Metric label={`TB nạp (${range} ngày)`} value={`${avgIn.toLocaleString('vi-VN')} kcal`} /><Metric label={`TB đốt (${range} ngày)`} value={`${avgOut.toLocaleString('vi-VN')} kcal`} /><Metric label="Nước hiệu dụng TB" value={`${avgWater.toLocaleString('vi-VN')} ml`} note={`Mục tiêu ${numberOrZero(days.at(-1)?.water_target_ml || 2000).toLocaleString('vi-VN')} ml`} /><Metric label="Ngày có ghi nhận" value={`${days.filter(day => day.kcal_in > 0 || day.kcal_out > 0 || day.water_ml > 0).length}/${days.length}`} note="có dữ liệu" /></View>

        <View style={styles.card}><View style={styles.cardHeader}><Text style={styles.title}>Cân nặng & BMI</Text><Text style={styles.muted}>Chỉ hiện lần cân đã ghi</Text></View><View style={styles.metricGrid}><Metric label="Cân nặng gần nhất" value={latestWeight ? `${latestWeight.toFixed(1)} kg` : '—'} note={weightDelta === null ? 'Chưa đủ dữ liệu' : `${weightDelta > 0 ? 'Tăng' : 'Giảm'} ${Math.abs(weightDelta).toFixed(1)} kg`} /><Metric label="Chỉ số BMI" value={latestBmi ? latestBmi.toFixed(1) : '—'} note={latestBmi ? 'Tham khảo' : 'Chưa đủ dữ liệu'} /></View><Text style={styles.muted}>Biểu đồ chỉ hiển thị các mốc cân nặng bạn đã tự ghi.</Text></View>
      </> : null}
    </ScrollView>
  );
}

function Metric({ label, value, note }: { label: string; value: string; note?: string }) {
  return <View style={styles.metric}><Text style={styles.muted}>{label}</Text><Text style={styles.metricValue}>{value}</Text>{note ? <Text style={styles.link}>{note}</Text> : null}</View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background }, content: { padding: spacing.md, paddingBottom: spacing.xl * 2, gap: spacing.md }, card: { padding: spacing.md, borderRadius: radii.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.md }, cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm }, title: { ...typography.titleMd, color: colors.text }, smallStrong: { ...typography.labelSm, color: colors.text }, muted: { ...typography.bodySm, color: colors.mutedText }, error: { ...typography.bodyMd, color: colors.danger, textAlign: 'center' }, rangeTabs: { flexDirection: 'row', gap: spacing.xs, padding: spacing.xs, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, rangeTab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm }, rangeTabActive: { backgroundColor: colors.primary }, rangeText: { ...typography.labelSm, color: colors.mutedText }, rangeTextActive: { color: colors.onPrimary }, legend: { flexDirection: 'row', gap: spacing.sm }, legendIn: { ...typography.labelSm, color: colors.primary }, legendOut: { ...typography.labelSm, color: '#4E77B8' }, chart: { height: 144, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.border, paddingTop: spacing.sm }, dayColumn: { flex: 1, height: 136, alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs }, bars: { height: 108, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }, bar: { width: 7, borderTopLeftRadius: 4, borderTopRightRadius: 4 }, barIn: { backgroundColor: colors.primary }, barOut: { backgroundColor: '#4E77B8' }, dayLabel: { ...typography.labelSm, color: colors.mutedText }, selectedDay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm, padding: spacing.sm, borderRadius: radii.sm, backgroundColor: colors.background }, openDiary: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: spacing.xs }, link: { ...typography.labelSm, color: colors.primary }, metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }, metric: { flexGrow: 1, flexBasis: '46%', minHeight: 82, padding: spacing.md, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: spacing.xs }, metricValue: { ...typography.headlineMd, color: colors.text }, stateCard: { padding: spacing.lg, borderRadius: radii.md, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: spacing.sm }, retry: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
