import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { Alert, Button, Card, Screen, colors } from '../../../components';
import {
  nutritionService,
  type NutritionPlan,
  type PlanStatus,
} from '../../../core/services/nutrition.service';
import { PlanBadge } from '../components/PlanDayCards';
import {
  amount,
  daysBetween,
  fullDate,
  message,
  planNames,
} from '../plan-display';

export function PlanHistoryScreen({
  onBack,
  onCreate,
  onSelect,
}: {
  onBack: () => void;
  onCreate: () => void;
  onSelect: (plan: NutritionPlan) => void;
}) {
  const [plans, setPlans] = useState<NutritionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const statuses: PlanStatus[] = ['ACTIVE', 'COMPLETED', 'ABANDONED'];
    Promise.all(
      statuses.map(status =>
        nutritionService.listPlans(
          { status, is_template: false },
          controller.signal,
        ),
      ),
    )
      .then(groups => {
        if (!controller.signal.aborted)
          setPlans(
            groups
              .flat()
              .sort((a, b) => b.date_from.localeCompare(a.date_from)),
          );
      })
      .catch(reason => {
        if (!controller.signal.aborted)
          setError(message(reason, 'Không thể tải lịch sử kế hoạch.'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [revision]);
  return (
    <Screen edges={['top', 'bottom']}>
      <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Quay lại kế hoạch"
          onPress={onBack}
          className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
        >
          <ChevronLeft size={19} color={colors.text} />
        </Pressable>
        <Text className="text-ui-titleMd text-brand-text">
          Lịch sử kế hoạch
        </Text>
      </View>
      <ScrollView contentContainerClassName="p-ui-md gap-ui-sm pb-ui-lg">
        <Button fullWidth onPress={onCreate}>
          + Tạo kế hoạch mới
        </Button>
        <View className="flex-row items-center justify-between mt-ui-sm">
          <Text className="text-ui-titleMd text-brand-text">
            Các kế hoạch của bạn
          </Text>
          {!loading && !error ? (
            <Text className="text-ui-labelSm text-brand-mutedText">
              {plans.length} kế hoạch
            </Text>
          ) : null}
        </View>
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : error ? (
          <>
            <Alert tone="error" message={error} />
            <Button
              variant="outline"
              onPress={() => setRevision(value => value + 1)}
            >
              Thử lại
            </Button>
          </>
        ) : plans.length ? (
          plans.map(plan => {
            const target = plan.goal_snapshot?.daily_kcal_target;
            return (
              <Pressable
                key={plan.id}
                accessibilityRole="button"
                accessibilityLabel={`Xem kế hoạch ${plan.title ?? ''}`}
                onPress={() => onSelect(plan)}
              >
                <Card
                  className={`gap-ui-sm ${
                    plan.status === 'ACTIVE' ? '!border-brand-primary' : ''
                  }`}
                >
                  <View className="flex-row items-start gap-ui-sm">
                    <Text className="flex-1 text-ui-titleMd text-brand-text">
                      {plan.title || 'Kế hoạch của bạn'}
                    </Text>
                    <PlanBadge
                      label={
                        plan.status
                          ? planNames[plan.status]
                          : 'Chưa có trạng thái'
                      }
                      positive={
                        plan.status === 'ACTIVE' || plan.status === 'COMPLETED'
                      }
                      danger={plan.status === 'ABANDONED'}
                    />
                  </View>
                  <Text className="text-ui-bodySm text-brand-mutedText">
                    {fullDate(plan.date_from)} – {fullDate(plan.date_to)} ·{' '}
                    {daysBetween(plan.date_from, plan.date_to)} ngày
                  </Text>
                  <View className="flex-row flex-wrap items-center justify-between gap-ui-xs border-t border-brand-border pt-ui-sm">
                    <Text className="text-ui-labelSm text-brand-mutedText">
                      Mục tiêu:{' '}
                      {amount(
                        typeof target === 'number' ? target : null,
                        'kcal/ngày',
                      )}
                    </Text>
                    <View className="flex-row items-center">
                      <Text className="text-ui-labelSm text-brand-primary">
                        {plan.status === 'ACTIVE'
                          ? 'Xem lịch trình'
                          : 'Xem chi tiết'}
                      </Text>
                      <ChevronRight size={14} color={colors.primary} />
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })
        ) : (
          <Card>
            <Text className="text-ui-bodyMd text-brand-mutedText">
              Bạn chưa có kế hoạch đã lưu.
            </Text>
          </Card>
        )}
        <Text className="mt-ui-sm text-center text-ui-labelSm text-brand-mutedText">
          Chọn một kế hoạch để xem chi tiết từng ngày
        </Text>
      </ScrollView>
    </Screen>
  );
}
