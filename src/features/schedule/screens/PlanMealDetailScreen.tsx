import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  Alert,
  Button,
  Card,
  ConfirmDialog,
  Screen,
  colors,
} from '../../../components';
import type {
  NutritionPlan,
  NutritionPlanMeal,
} from '../../../core/services/nutrition.service';
import { MealNutrition } from '../components/MealNutrition';
import { PlanPortionReference } from '../components/PlanPortionReference';
import { PlanBadge } from '../components/PlanDayCards';
import { usePlanMeal } from '../hooks/usePlanMeal';
import {
  mealAmount as amount,
  mealStatusDescriptions,
  mealStatusNames,
  portionKcal,
  portionName,
  portionReady,
  portionsOf,
} from '../meal-display';
import { fullDate, mealNames } from '../plan-display';
import { PlanPortionScreen } from './PlanPortionScreen';

export function PlanMealDetailScreen({
  plan,
  date,
  meal,
  mealIndex,
  onBack,
  onChanged,
}: {
  plan: NutritionPlan;
  date: string;
  meal: NutritionPlanMeal;
  mealIndex: number;
  onBack: () => void;
  onChanged: () => void;
}) {
  const data = usePlanMeal({ plan, date, meal, mealIndex, onChanged });
  const [selected, setSelected] = useState<number | null>(null);
  const [confirmation, setConfirmation] = useState<'finish' | 'skip' | null>(
    null,
  );
  const portions = portionsOf(meal);
  const plannedKcal =
    data.state?.planned.kcal ??
    (portions.every(item => typeof portionKcal(item) === 'number')
      ? portions.reduce((total, item) => total + Number(portionKcal(item)), 0)
      : null);
  const status = data.state?.status;
  const canWrite = data.canEdit && data.ready && !data.busy;
  const hasRecords = !!data.state?.summary.checked_in_items;
  const recorded = (index: number) =>
    data.records.some(item => item.plan_item_index === index);
  const blockedReason = (index: number) => {
    if (data.future)
      return 'Chưa đến ngày ghi nhận. Bạn có thể xem trước khẩu phần dự kiến.';
    if (!data.canEdit)
      return 'Bạn chỉ có thể ghi nhận trong kế hoạch đang theo.';
    if (!data.ready)
      return 'Cần tải đủ trạng thái và khẩu phần đã ghi trước khi xác nhận.';
    if (data.closed)
      return 'Bữa ăn đã đóng. Quay lại chi tiết bữa và mở lại trước khi ghi thêm.';
    if (recorded(index))
      return 'Khẩu phần này đã được ghi vào Nhật ký. Mở lại bữa không cho phép ghi trùng khẩu phần.';
    if (!portionReady(portions[index]))
      return 'Khẩu phần gốc chưa đủ khối lượng, năng lượng hoặc chỉ số dinh dưỡng. Chưa thể tính và lưu lượng đã ăn.';
    return null;
  };
  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (data.busy) return true;
        if (selected !== null) setSelected(null);
        else onBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [selected, data.busy, onBack]);

  if (selected !== null && portions[selected])
    return (
      <PlanPortionScreen
        key={selected}
        item={portions[selected]}
        combined={!Array.isArray(meal.items)}
        blockedReason={blockedReason(selected)}
        error={data.error}
        busy={data.busy}
        onBack={() => setSelected(null)}
        onConfirm={weight => data.checkIn(selected, weight)}
        onReload={data.reload}
      />
    );
  return (
    <Screen edges={['top', 'bottom']}>
      <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại kế hoạch"
          disabled={data.busy}
          onPress={onBack}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronLeft size={19} color={colors.text} />
        </Pressable>
        <Text className="flex-1 text-ui-titleMd text-brand-text">
          Chi tiết bữa trong kế hoạch
        </Text>
      </View>
      <ScrollView contentContainerClassName="p-ui-md gap-ui-md">
        {data.loading ? <ActivityIndicator color={colors.primary} /> : null}
        {data.error ? (
          <View className="gap-ui-xs">
            <Alert tone="warning" message={data.error} />
            <Button variant="text" onPress={data.reload} disabled={data.busy}>
              Tải lại
            </Button>
          </View>
        ) : null}
        {data.future ? (
          <Alert
            tone="info"
            message="Đây là bữa ăn dự kiến cho ngày sắp tới. Chưa thể ghi nhận đã ăn hoặc kết thúc bữa."
          />
        ) : !data.canEdit ? (
          <Alert
            tone="info"
            message="Kế hoạch này chỉ xem. Bạn chỉ ghi nhận và thay đổi bữa trong kế hoạch đang theo."
          />
        ) : null}
        <Card className="gap-ui-sm">
          <Text className="text-ui-labelSm text-brand-mutedText">
            {fullDate(date)} · Dự kiến {meal.scheduled_time ?? 'Chưa có giờ'}
          </Text>
          <View className="flex-row items-center justify-between gap-ui-sm">
            <Text className="text-ui-titleMd text-brand-text">
              {mealNames[meal.meal_type ?? ''] ?? 'Bữa ăn'}
            </Text>
            {status ? (
              <PlanBadge
                label={mealStatusNames[status]}
                positive={status === 'FINISHED'}
                danger={status === 'SKIPPED'}
              />
            ) : null}
          </View>
          <Text className="text-ui-bodySm text-brand-mutedText">
            {status
              ? mealStatusDescriptions[status]
              : 'Chưa tải được trạng thái của bữa này.'}
          </Text>
        </Card>
        <View className="flex-row flex-wrap items-center justify-between gap-ui-xs">
          <Text className="text-ui-titleMd text-brand-text">Theo kế hoạch</Text>
          <Text className="text-ui-labelSm text-brand-mutedText">
            {portions.length} mục · {amount(plannedKcal, 'kcal')} dự kiến
          </Text>
        </View>
        {portions.map((item, index) => (
          <Pressable
            key={index}
            accessibilityRole="button"
            accessibilityLabel={`Xem khẩu phần ${portionName(item)}`}
            onPress={() => setSelected(index)}
          >
            <Card className="gap-ui-sm">
              <View className="flex-row items-center justify-between gap-ui-sm">
                <Text className="flex-1 text-ui-labelSm text-brand-primary">
                  {Array.isArray(meal.items)
                    ? 'Món trong kế hoạch'
                    : 'Khẩu phần tổng hợp'}
                </Text>
                <PlanBadge
                  label={
                    data.loading
                      ? 'Đang tải'
                      : recorded(index)
                      ? 'Đã ghi nhận'
                      : !data.ready
                      ? 'Chưa tải được'
                      : data.closed
                      ? 'Không ghi nhận'
                      : 'Chờ ghi nhận'
                  }
                  positive={recorded(index)}
                />
              </View>
              <Text className="text-ui-bodyMd font-semibold text-brand-text">
                {portionName(item)}
              </Text>
              <PlanPortionReference item={item} />
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-ui-labelSm text-brand-mutedText">
                  {portionReady(item)
                    ? 'Xem và ghi nhận lượng thực tế đã ăn'
                    : 'Thiếu dữ liệu khẩu phần gốc; chỉ có thể xem'}
                </Text>
                <ChevronRight size={16} color={colors.mutedText} />
              </View>
            </Card>
          </Pressable>
        ))}
        <View className="flex-row flex-wrap items-center justify-between gap-ui-xs">
          <Text className="text-ui-titleMd text-brand-text">Đã ghi nhận</Text>
          <Text className="text-ui-labelSm text-brand-mutedText">
            {data.records.length} món ·{' '}
            {amount(data.state?.actual.kcal, 'kcal')} thực tế
          </Text>
        </View>
        {data.state && data.ready ? (
          <Card className="gap-ui-sm !bg-brand-primaryTint !border-brand-primary">
            <Text className="text-ui-bodyMd font-semibold text-brand-primary">
              Tổng thực tế của bữa
            </Text>
            <MealNutrition values={data.state.actual} />
          </Card>
        ) : null}
        {data.records.map((item, index) => (
          <Card key={item.id ?? index} className="gap-ui-sm">
            <Text className="text-ui-bodyMd font-semibold text-brand-text">
              {item.food_name_vi || 'Khẩu phần đã ăn'}
            </Text>
            <Text className="text-ui-labelSm text-brand-mutedText">
              Thực tế đã ăn: {amount(item.weight_g, 'g')} · Đã lưu trong Nhật ký
            </Text>
            <MealNutrition values={{ ...item, kcal: item.estimated_kcal }} />
          </Card>
        ))}
        {data.ready && !data.records.length ? (
          <Text className="text-ui-bodySm text-brand-mutedText">
            Chưa có khẩu phần nào được ghi nhận cho bữa này.
          </Text>
        ) : null}
      </ScrollView>
      <View className="border-t border-brand-border bg-brand-surface p-ui-md gap-ui-sm">
        {data.closed ? (
          <Button
            fullWidth
            disabled={!canWrite || !data.state?.can_reopen}
            loading={data.busy}
            onPress={() => data.changeState('reopen')}
          >
            Mở lại bữa
          </Button>
        ) : (
          <View className="flex-row gap-ui-sm">
            <Button
              className="flex-1"
              variant="outline"
              disabled={!canWrite}
              onPress={() => setConfirmation(hasRecords ? 'finish' : 'skip')}
            >
              {hasRecords ? 'Kết thúc bữa' : 'Bỏ bữa'}
            </Button>
            <Button
              className="flex-1"
              disabled={
                !canWrite ||
                !portions.some(
                  (item, index) => !recorded(index) && portionReady(item),
                )
              }
              onPress={() =>
                setSelected(
                  portions.findIndex(
                    (item, index) => !recorded(index) && portionReady(item),
                  ),
                )
              }
            >
              Ghi nhận đã ăn
            </Button>
          </View>
        )}
      </View>
      <ConfirmDialog
        visible={confirmation !== null}
        title={confirmation === 'skip' ? 'Xác nhận bỏ bữa?' : 'Kết thúc bữa?'}
        description={
          confirmation === 'skip'
            ? 'Bữa chưa có khẩu phần đã ghi nhận. Xác nhận sẽ đánh dấu bỏ bữa và đóng bữa; bạn có thể mở lại nếu cần.'
            : 'Giữ lại các khẩu phần đã ghi. Những khẩu phần chưa ghi không được tính là đã ăn. Bạn có thể mở lại bữa sau.'
        }
        confirmLabel={
          confirmation === 'skip' ? 'Xác nhận bỏ bữa' : 'Kết thúc bữa'
        }
        loading={data.busy}
        dismissOnBackdrop={!data.busy}
        onCancel={() => {
          if (!data.busy) setConfirmation(null);
        }}
        onConfirm={async () => {
          if (confirmation) {
            await data.changeState(confirmation);
            setConfirmation(null);
          }
        }}
      />
    </Screen>
  );
}
