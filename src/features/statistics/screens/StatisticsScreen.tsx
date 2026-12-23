import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import ArrowUpRight from 'lucide-react-native/icons/arrow-up-right';
import Svg, {
  Circle as SvgCircle,
  Line,
  Polyline,
} from 'react-native-svg';
import { colors, radii, spacing, typography } from '../../../components';
import {
  buildWeightSeries,
  formatWeightKg,
  type WeightPoint,
} from '../../../core/services/weight.service';
import {
  wellnessService,
  type DailyWellnessStat,
  type WellnessMeasurement,
  type WellnessStats,
} from '../../../core/services/wellness.service';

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
  return Number.isNaN(date.getTime())
    ? value
    : `${String(date.getDate()).padStart(2, '0')}/${String(
        date.getMonth() + 1,
      ).padStart(2, '0')}/${date.getFullYear()}`;
}

function formatShortDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : `${String(date.getDate()).padStart(2, '0')}/${String(
        date.getMonth() + 1,
      ).padStart(2, '0')}`;
}

function numberOrZero(value: unknown) {
  const result = Number(value);
  return Number.isFinite(result) ? result : 0;
}

export function StatisticsScreen({
  onOpenDiary,
}: {
  onOpenDiary: () => void;
}) {
  const [range, setRange] = useState<Range>(7);
  const [stats, setStats] = useState<WellnessStats | null>(null);
  const [measurements, setMeasurements] = useState<WellnessMeasurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [kcalChartViewportWidth, setKcalChartViewportWidth] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startDate = getRangeStart(range);
    const endDate = isoDate(new Date());
    const measurementStartDate = getRangeStart(30);
    try {
      const [result, measurementResult] = await Promise.all([
        wellnessService.getStats({
          start_date: startDate,
          end_date: endDate,
        }),
        wellnessService
          .getMeasurements({ start_date: measurementStartDate, end_date: endDate })
          .catch(() => [] as WellnessMeasurement[]),
      ]);
      setStats(result);
      setMeasurements(Array.isArray(measurementResult) ? measurementResult : []);
    } catch {
      setStats(null);
      setMeasurements([]);
      setError('Không tải được thống kê. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load().catch(() => undefined);
  }, [load]);

  const days = useMemo<DailyWellnessStat[]>(() => {
    const source = Array.isArray(stats?.days) ? stats.days : [];
    return source.slice(-range);
  }, [range, stats?.days]);
  const allWeightSeries = useMemo(
    () => buildWeightSeries(measurements),
    [measurements],
  );
  const weightSeries = useMemo(() => {
    const visibleFrom = getRangeStart(range);
    return allWeightSeries.filter(point => point.date >= visibleFrom);
  }, [allWeightSeries, range]);
  const maxKcal = Math.max(
    1,
    ...days.map(day =>
      Math.max(numberOrZero(day.kcal_in), numberOrZero(day.kcal_out)),
    ),
  );
  const kcalAxisStep = Math.max(100, Math.ceil(maxKcal / 3 / 100) * 100);
  const kcalAxisMax = kcalAxisStep * 3;
  const avgIn = days.length
    ? Math.round(
        days.reduce((sum, day) => sum + numberOrZero(day.kcal_in), 0) /
          days.length,
      )
    : 0;
  const avgOut = days.length
    ? Math.round(
        days.reduce((sum, day) => sum + numberOrZero(day.kcal_out), 0) /
          days.length,
      )
    : 0;
  const avgWater = days.length
    ? Math.round(
        days.reduce((sum, day) => sum + numberOrZero(day.water_ml), 0) /
          days.length,
      )
    : 0;
  const statWeights = days
    .map(day => numberOrZero(day.weight_kg))
    .filter(value => value > 0);
  const latestWeight = weightSeries.at(-1)?.weightKg ?? statWeights.at(-1);
  const weightDelta =
    weightSeries.length > 1
      ? weightSeries[weightSeries.length - 1].weightKg -
        weightSeries[0].weightKg
      : null;
  const weightNote =
    latestWeight === undefined
      ? 'Chưa đủ dữ liệu'
      : weightDelta === null
      ? 'Chưa đủ dữ liệu'
      : Math.abs(weightDelta) < 0.05
      ? 'Không đổi trong kỳ'
      : `${weightDelta > 0 ? 'Tăng' : 'Giảm'} ${Math.abs(
          weightDelta,
        ).toFixed(1)} kg`;
  const latestBmi = days
    .map(day => numberOrZero(day.bmi))
    .filter(value => value > 0)
    .at(-1);
  const hasData =
    weightSeries.length > 0 ||
    days.some(
      day =>
        numberOrZero(day.kcal_in) > 0 ||
        numberOrZero(day.kcal_out) > 0 ||
        numberOrZero(day.water_ml) > 0 ||
        Boolean(day.weight_kg),
    );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.rangeTabs} accessibilityRole="tablist">
        {[7, 30].map(value => (
          <Pressable
            key={value}
            accessibilityRole="tab"
            accessibilityState={{ selected: range === value }}
            onPress={() => setRange(value as Range)}
            style={[
              styles.rangeTab,
              range === value && styles.rangeTabActive,
            ]}
          >
            <Text
              style={[
                styles.rangeText,
                range === value && styles.rangeTextActive,
              ]}
            >
              {value} ngày
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={styles.stateCard}>
          <ActivityIndicator color={colors.primary} />
          <Text style={styles.muted}>Đang tải thống kê...</Text>
        </View>
      ) : error ? (
        <View style={styles.stateCard}>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={load} style={styles.retry}>
            <Text style={styles.link}>↻  Thử lại</Text>
          </Pressable>
        </View>
      ) : !hasData ? (
        <View style={styles.stateCard}>
          <Text style={styles.title}>Chưa có dữ liệu</Text>
          <Text style={styles.muted}>
            Hãy ghi nhận bữa ăn, nước uống hoặc buổi tập để xem xu hướng.
          </Text>
        </View>
      ) : null}

      {!loading && !error ? (
        <>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <Text style={styles.title}>Calo ăn và calo tập</Text>
                <Text style={styles.muted}>
                  {days.length
                    ? `${formatDate(days[0].date)} – ${formatDate(
                        days.at(-1)?.date ?? days[0].date,
                      )}`
                    : 'Chưa có dữ liệu'}
                </Text>
              </View>
              <View style={styles.legend}>
                <Text style={styles.legendIn}>● Ăn</Text>
                <Text style={styles.legendOut}>● Tập</Text>
              </View>
            </View>
            <View style={styles.kcalChartRow}>
              <View style={styles.kcalYAxis}>
                <Text style={styles.kcalAxisUnit}>kcal</Text>
                {[kcalAxisMax, kcalAxisStep * 2, kcalAxisStep, 0].map((tick, index) => (
                  <Text key={tick} style={[styles.kcalAxisLabel, { top: [18, 54, 90, 126][index] }]}>{tick.toLocaleString('vi-VN')}</Text>
                ))}
              </View>
              <View style={styles.kcalChartViewport} onLayout={event => setKcalChartViewportWidth(event.nativeEvent.layout.width)}>
                <ScrollView horizontal showsHorizontalScrollIndicator={range === 30}>
                  <View style={[styles.chart, { width: range === 30 ? Math.max(kcalChartViewportWidth, days.length * 22) : kcalChartViewportWidth || 300 }]}>
                    {days.map((day, index) => {
                      const showDay = range === 7 || index === 0 || index === days.length - 1 || index % 5 === 0;
                      return (
                        <View key={day.date} style={[styles.dayColumn, range === 30 && styles.dayColumnWide]}>
                          <View style={styles.bars}>
                            <View
                              style={[
                                styles.bar,
                                styles.barIn,
                                { height: numberOrZero(day.kcal_in) > 0 ? Math.max(2, (104 * numberOrZero(day.kcal_in)) / kcalAxisMax) : 0 },
                              ]}
                            />
                            <View
                              style={[
                                styles.bar,
                                styles.barOut,
                                { height: numberOrZero(day.kcal_out) > 0 ? Math.max(2, (104 * numberOrZero(day.kcal_out)) / kcalAxisMax) : 0 },
                              ]}
                            />
                          </View>
                          <Text style={styles.dayLabel}>{showDay ? formatDay(day.date) : ''}</Text>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            </View>
            {range === 30 ? <Text style={styles.chartHint}>Vuốt ngang biểu đồ để xem đủ 30 ngày</Text> : null}
            <View style={styles.selectedDay}>
              <View style={styles.flex}>
                <Text style={styles.smallStrong}>
                  {days.length
                    ? `Ngày ${formatDate(days.at(-1)?.date ?? '')}`
                    : 'Chưa có dữ liệu'}
                </Text>
                <Text style={styles.muted}>
                  {Math.round(numberOrZero(days.at(-1)?.kcal_in))} kcal ăn ·{' '}
                  {Math.round(numberOrZero(days.at(-1)?.kcal_out))} kcal tập ·{' '}
                  {Math.round(
                    numberOrZero(days.at(-1)?.water_ml),
                  ).toLocaleString('vi-VN')}{' '}
                  ml nước
                </Text>
              </View>
              <Pressable onPress={onOpenDiary} style={styles.openDiary}>
                <Text style={styles.link}>Nhật ký ngày</Text>
                <ArrowUpRight size={14} color={colors.primary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.metricGrid}>
            <Metric
              label={`TB nạp (${range} ngày)`}
              value={`${avgIn.toLocaleString('vi-VN')} kcal`}
            />
            <Metric
              label={`TB đốt (${range} ngày)`}
              value={`${avgOut.toLocaleString('vi-VN')} kcal`}
            />
            <Metric
              label="Nước hiệu dụng TB"
              value={`${avgWater.toLocaleString('vi-VN')} ml`}
              note={`Mục tiêu ${numberOrZero(
                days.at(-1)?.water_target_ml || 2000,
              ).toLocaleString('vi-VN')} ml`}
            />
            <Metric
              label="Ngày có ghi nhận"
              value={`${
                days.filter(
                  day =>
                    day.kcal_in > 0 || day.kcal_out > 0 || day.water_ml > 0,
                ).length
              }/${days.length}`}
              note="có dữ liệu"
            />
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.flex}>
                <Text style={styles.title}>Cân nặng & BMI</Text>
                <Text style={styles.muted}>Các mốc cân nặng đã ghi</Text>
              </View>
            </View>
            <View style={styles.metricGrid}>
              <Metric
                label="Cân nặng gần nhất"
                value={
                  latestWeight === undefined
                    ? '—'
                    : `${formatWeightKg(latestWeight)} kg`
                }
                note={weightNote}
              />
              <Metric
                label="Chỉ số BMI"
                value={latestBmi ? latestBmi.toFixed(1) : '—'}
                note={latestBmi ? 'Tham khảo' : 'Chưa đủ dữ liệu'}
              />
            </View>
            <View style={styles.weightChartSection}>
              <View style={styles.weightChartHeader}>
                <Text style={styles.smallStrong}>Biểu đồ cân nặng</Text>
                {weightSeries.length ? (
                  <Text style={styles.muted}>
                    {weightSeries.length} mốc
                  </Text>
                ) : null}
              </View>
              <WeightChart points={weightSeries} scalePoints={allWeightSeries} range={range} />
            </View>
            <Text style={styles.muted}>
              Biểu đồ chỉ hiển thị các mốc cân nặng bạn đã ghi.
            </Text>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

function WeightChart({
  points,
  scalePoints,
  range,
}: {
  points: WeightPoint[];
  scalePoints: WeightPoint[];
  range: Range;
}) {
  const [measuredWidth, setMeasuredWidth] = useState(0);

  if (!points.length) {
    return (
      <View style={styles.weightEmpty}>
        <Text style={styles.muted}>
          Chưa có mốc cân nặng nào trong {range} ngày qua. Hãy ghi cân nặng
          hôm nay để bắt đầu theo dõi.
        </Text>
      </View>
    );
  }

  const chartWidth = measuredWidth > 0 ? measuredWidth : 320;
  const chartHeight = 180;
  const paddingLeft = 42;
  const paddingRight = 12;
  const paddingTop = 16;
  const paddingBottom = 18;
  const innerWidth = Math.max(1, chartWidth - paddingLeft - paddingRight);
  const innerHeight = chartHeight - paddingTop - paddingBottom;
  const values = (scalePoints.length ? scalePoints : points).map(point => point.weightKg);
  const minWeight = Math.min(...values);
  const maxWeight = Math.max(...values);
  const padding = Math.max(0.5, (maxWeight - minWeight) * 0.15);
  const domainMin = minWeight - padding;
  const domainMax = maxWeight + padding;
  const domainSpan = domainMax - domainMin || 1;

  const coordinates = points.map((point, index) => {
    const x =
      points.length === 1
        ? paddingLeft + innerWidth / 2
        : paddingLeft + (index / (points.length - 1)) * innerWidth;
    const y =
      paddingTop + ((domainMax - point.weightKg) / domainSpan) * innerHeight;
    return { ...point, x, y };
  });
  const polylinePoints = coordinates
    .map(point => `${point.x},${point.y}`)
    .join(' ');
  const ticks = [
    { value: domainMax, y: paddingTop },
    { value: (domainMax + domainMin) / 2, y: paddingTop + innerHeight / 2 },
    { value: domainMin, y: paddingTop + innerHeight },
  ];
  const firstWeight = points[0].weightKg;
  const lastWeight = points[points.length - 1].weightKg;
  const accessibilityLabel =
    points.length === 1
      ? `Biểu đồ cân nặng 1 mốc, ${formatWeightKg(firstWeight)} kg`
      : `Biểu đồ cân nặng ${points.length} mốc, từ ${formatWeightKg(
          firstWeight,
        )} kg đến ${formatWeightKg(lastWeight)} kg`;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <View
        style={styles.chartHost}
        onLayout={event => setMeasuredWidth(event.nativeEvent.layout.width)}
      >
        <Svg width={chartWidth} height={chartHeight}>
          {ticks.map((tick, index) => (
            <Line
              key={`grid-${index}`}
              x1={paddingLeft}
              y1={tick.y}
              x2={chartWidth - paddingRight}
              y2={tick.y}
              stroke={colors.border}
              strokeWidth={1}
            />
          ))}
          <Line
            x1={paddingLeft}
            y1={paddingTop}
            x2={paddingLeft}
            y2={chartHeight - paddingBottom}
            stroke={colors.border}
            strokeWidth={1}
          />
          {coordinates.length > 1 ? (
            <Polyline
              points={polylinePoints}
              fill="none"
              stroke={colors.primary}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}
          {coordinates.map((point, index) => (
            <SvgCircle
              key={`${point.date}-${index}`}
              cx={point.x}
              cy={point.y}
              r={coordinates.length === 1 ? 5 : 4}
              fill={colors.surface}
              stroke={colors.primary}
              strokeWidth={2.5}
            />
          ))}
        </Svg>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {ticks.map((tick, index) => (
            <Text
              key={`tick-${index}`}
              style={[styles.yAxisLabel, { top: tick.y - 7 }]}
            >
              {formatWeightKg(tick.value)}
            </Text>
          ))}
        </View>
      </View>
      <View style={[styles.xAxis, points.length === 1 && styles.xAxisSinglePoint]}>
        <Text style={styles.axisLabel}>
          {formatShortDate(points[0].date)}
        </Text>
        {points.length > 2 ? (
          <Text style={styles.axisLabel}>
            {formatShortDate(points[Math.floor((points.length - 1) / 2)].date)}
          </Text>
        ) : null}
        {points.length > 1 ? (
          <Text style={styles.axisLabel}>
            {formatShortDate(points[points.length - 1].date)}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

function Metric({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note?: string;
}) {
  return (
    <View style={styles.metric}>
      <Text style={styles.muted}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {note ? <Text style={styles.link}>{note}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.md,
  },
  flex: { flex: 1, gap: spacing.xs },
  card: {
    padding: spacing.md,
    borderRadius: radii.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  title: { ...typography.titleMd, color: colors.text },
  smallStrong: { ...typography.labelSm, color: colors.text },
  muted: { ...typography.bodySm, color: colors.mutedText },
  error: { ...typography.bodyMd, color: colors.danger, textAlign: 'center' },
  rangeTabs: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rangeTab: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  rangeTabActive: { backgroundColor: colors.primary },
  rangeText: { ...typography.labelSm, color: colors.mutedText },
  rangeTextActive: { color: colors.onPrimary },
  legend: { flexDirection: 'row', gap: spacing.sm },
  legendIn: { ...typography.labelSm, color: colors.primary },
  legendOut: { ...typography.labelSm, color: '#4E77B8' },
  kcalChartRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  kcalYAxis: { width: 42, height: 144, position: 'relative', alignItems: 'flex-end' },
  kcalAxisUnit: { ...typography.labelSm, color: colors.mutedText, position: 'absolute', top: 0, right: 0 },
  kcalAxisLabel: { ...typography.labelSm, color: colors.mutedText, position: 'absolute', right: 0 },
  chartHint: { ...typography.bodySm, color: colors.mutedText },
  chart: {
    height: 144,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
    paddingTop: spacing.sm,
  },
  dayColumn: {
    flex: 1,
    height: 136,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  dayColumnWide: { flex: 0, width: 22 },
  kcalChartViewport: { flex: 1 },
  bars: {
    height: 108,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  bar: { width: 7, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  barIn: { backgroundColor: colors.primary },
  barOut: { backgroundColor: '#4E77B8' },
  dayLabel: { ...typography.labelSm, color: colors.mutedText },
  selectedDay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
  },
  openDiary: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  link: { ...typography.labelSm, color: colors.primary },
  metricGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metric: {
    flexGrow: 1,
    flexBasis: '46%',
    minHeight: 82,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  metricValue: { ...typography.headlineMd, color: colors.text },
  stateCard: {
    padding: spacing.lg,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    gap: spacing.sm,
  },
  retry: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  weightChartSection: { gap: spacing.sm },
  weightChartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  weightEmpty: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.md,
    backgroundColor: colors.background,
  },
  chartHost: { height: 180, width: '100%' },
  yAxisLabel: {
    position: 'absolute',
    left: 0,
    width: 36,
    textAlign: 'right',
    ...typography.labelSm,
    color: colors.mutedText,
  },
  xAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingLeft: 42,
    paddingRight: 12,
    marginTop: -6,
  },
  xAxisSinglePoint: { justifyContent: 'center' },
  axisLabel: { ...typography.labelSm, color: colors.mutedText },
});
