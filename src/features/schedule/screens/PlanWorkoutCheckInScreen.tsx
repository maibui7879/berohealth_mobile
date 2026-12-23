import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Info, Minus, Plus, RotateCcw } from 'lucide-react-native';
import { Alert, Screen, colors } from '../../../components';
import {
  nutritionService,
  type NutritionPlanWorkout,
  type PlanWorkoutStateResponse,
} from '../../../core/services/nutrition.service';
import { parseStrictInteger, STITCH_COLORS } from '../../diary/diary-helpers';
import { amount, fullDate } from '../plan-display';

function estimateKcal(workout: NutritionPlanWorkout, minutes: number) {
  const plannedMinutes = Number(workout.duration_minutes);
  const plannedKcal = Number(workout.burned_kcal);
  if (plannedMinutes > 0 && plannedKcal > 0) {
    return Math.max(1, Math.round((plannedKcal / plannedMinutes) * minutes));
  }
  return Math.max(1, Math.round(minutes * 5));
}

export function PlanWorkoutCheckInScreen({
  planId,
  date,
  workoutIndex,
  workout,
  state,
  futureDay = false,
  onBack,
  onChanged,
}: {
  planId: string;
  date: string;
  workoutIndex: number;
  workout: NutritionPlanWorkout;
  state?: PlanWorkoutStateResponse;
  futureDay?: boolean;
  onBack: () => void;
  onChanged: () => void;
}) {
  const plannedMinutes = Math.max(1, Math.round(workout.duration_minutes ?? 30));
  const [minutesText, setMinutesText] = useState(String(plannedMinutes));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(state?.status === 'COMPLETED');
  const [error, setError] = useState<string | null>(null);

  const minutes = Number(minutesText);
  const estimatedKcal = useMemo(
    () =>
      estimateKcal(
        workout,
        Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : plannedMinutes,
      ),
    [minutes, plannedMinutes, workout],
  );

  const changeMinutes = (delta: number) => {
    const current = Number(minutesText);
    const next = Number.isFinite(current) && current > 0 ? Math.round(current) : plannedMinutes;
    setMinutesText(String(Math.min(1440, Math.max(1, next + delta))));
    setError(null);
  };

  const handleConfirm = async () => {
    if (saving || saved) return;
    if (futureDay) {
      setError('Chưa thể xác nhận buổi tập của một ngày trong tương lai.');
      return;
    }
    const check = parseStrictInteger(minutesText, { min: 1, max: 1440 });
    if (!check.ok) {
      setError('Thời lượng thực tế phải là số nguyên từ 1 đến 1.440 phút.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await nutritionService.checkInPlanWorkout(planId, {
        date,
        workout_index: workoutIndex,
        duration_minutes: check.value,
        burned_kcal: estimateKcal(workout, check.value),
      });
      setSaved(true);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể xác nhận buổi tập. Vui lòng thử lại.');
    } finally {
      setSaving(false);
    }
  };

  const handleReopen = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await nutritionService.reopenPlanWorkout(planId, {
        date,
        workout_index: workoutIndex,
      });
      setSaved(false);
      onChanged();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Không thể mở lại buổi tập.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']} style={{ backgroundColor: STITCH_COLORS.background }}>
      <View className="flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-background px-ui-md pb-ui-sm pt-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại chi tiết buổi tập"
          onPress={onBack}
          className="min-h-ui-minTouchTarget min-w-ui-minTouchTarget items-center justify-center rounded-ui-sm border border-brand-border bg-brand-surface active:bg-brand-primaryTint"
        >
          <Text className="text-2xl leading-6 text-brand-text">‹</Text>
        </Pressable>
        <Text accessibilityRole="header" className="text-ui-headlineMd text-brand-text">
          Xác nhận hoàn thành tập
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-ui-md p-ui-md pb-ui-lg"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-ui-xs rounded-ui-lg border border-brand-border bg-brand-surface p-ui-md">
          <Text className="text-ui-labelSm text-brand-mutedText">Ngày ghi nhận: {fullDate(date)}</Text>
          <Text className="text-ui-headlineMd text-brand-text">
            {workout.activity || 'Buổi tập theo kế hoạch'}
          </Text>
          <Text className="text-ui-bodySm text-brand-mutedText">
            Kế hoạch dự kiến: {amount(workout.duration_minutes, 'phút')} · {workout.note || 'Theo kế hoạch'}
          </Text>
        </View>

        <View className="gap-ui-sm rounded-ui-lg border border-brand-border bg-brand-surface p-ui-md">
          <Text className="text-ui-titleMd text-brand-text">Thời lượng thực tế (phút)</Text>
          <View className="flex-row items-center gap-ui-sm">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Giảm 5 phút"
              onPress={() => changeMinutes(-5)}
              className="min-h-ui-minTouchTarget min-w-ui-minTouchTarget items-center justify-center rounded-ui-sm border border-brand-border bg-brand-background active:bg-brand-primaryTint"
            >
              <Minus size={17} color={colors.text} />
            </Pressable>
            <TextInput
              value={minutesText}
              onChangeText={value => {
                setMinutesText(value);
                setError(null);
              }}
              keyboardType="number-pad"
              accessibilityLabel="Thời lượng thực tế (phút)"
              className="min-h-ui-minTouchTarget flex-1 rounded-ui-sm border border-brand-border bg-brand-surface px-ui-md text-center text-ui-headlineMd text-brand-text"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tăng 5 phút"
              onPress={() => changeMinutes(5)}
              className="min-h-ui-minTouchTarget min-w-ui-minTouchTarget items-center justify-center rounded-ui-sm border border-brand-border bg-brand-background active:bg-brand-primaryTint"
            >
              <Plus size={17} color={colors.text} />
            </Pressable>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-ui-sm rounded-ui-lg border border-brand-border bg-brand-surface p-ui-md">
          <View className="flex-1 gap-ui-xs">
            <Text className="text-ui-titleMd text-brand-text">Calo tiêu hao ước tính</Text>
            <Text className="text-ui-bodySm text-brand-mutedText">Tính theo thời lượng bạn nhập</Text>
          </View>
          <Text className="text-ui-headlineLg text-brand-primary">{estimatedKcal} kcal</Text>
        </View>

        <View className="flex-row items-start gap-ui-sm rounded-ui-sm border border-brand-primary/20 bg-brand-primaryTint px-ui-md py-ui-sm">
          <Info size={17} color={colors.primary} />
          <Text className="flex-1 text-ui-bodySm text-brand-onPrimaryTint">
            Khi xác nhận, BeroHealth sẽ tạo bản ghi trong Nhật ký tập và cập nhật trạng thái buổi tập trong Kế hoạch.
          </Text>
        </View>

        {futureDay ? <Alert tone="warning" message="Đây là buổi tập trong tương lai. Bạn có thể xem lịch nhưng chưa thể xác nhận." /> : null}
        {error ? <Alert tone="error" message={error} /> : null}
        {saved ? (
          <View className="flex-row items-center gap-ui-sm rounded-ui-sm border border-brand-primary/20 bg-brand-primaryTint px-ui-md py-ui-sm">
            <Check size={18} color={colors.primary} />
            <Text className="flex-1 text-ui-bodySm font-semibold text-brand-onPrimaryTint">
              Đã ghi nhận buổi tập và cập nhật kế hoạch.
            </Text>
          </View>
        ) : null}
      </ScrollView>

      <View className="gap-ui-sm border-t border-brand-border bg-brand-surface p-ui-md">
        {saved ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở lại buổi tập"
            disabled={saving}
            onPress={handleReopen}
            className="min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-sm border border-brand-border bg-brand-surface active:bg-brand-primaryTint"
          >
            {saving ? <ActivityIndicator color={colors.primary} /> : <RotateCcw size={16} color={colors.primary} />}
            <Text className="text-ui-labelLg text-brand-primary">Mở lại buổi tập</Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xác nhận hoàn thành"
            disabled={saving || futureDay}
            onPress={handleConfirm}
            className={`min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-sm bg-brand-primary px-ui-md py-ui-sm ${saving || futureDay ? 'opacity-[0.55]' : 'active:bg-brand-primaryPressed'}`}
          >
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Check size={16} color={colors.onPrimary} />}
            <Text className="text-ui-labelLg text-brand-onPrimary">
              {saving ? 'Đang lưu...' : 'Xác nhận hoàn thành'}
            </Text>
          </Pressable>
        )}
      </View>
    </Screen>
  );
}
