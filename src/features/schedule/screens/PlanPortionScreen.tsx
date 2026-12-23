import { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import {
  Alert,
  Button,
  Card,
  Screen,
  TextField,
  colors,
} from '../../../components';
import { MealNutrition } from '../components/MealNutrition';
import { PlanPortionReference } from '../components/PlanPortionReference';
import {
  mealAmount as amount,
  portionName,
  scalePortion,
  type PlanPortion,
} from '../meal-display';

export function PlanPortionScreen({
  item,
  combined,
  blockedReason,
  error,
  busy,
  onBack,
  onConfirm,
  onReload,
}: {
  item: PlanPortion;
  combined: boolean;
  blockedReason: string | null;
  error: string | null;
  busy: boolean;
  onBack: () => void;
  onConfirm: (weight: number) => Promise<boolean>;
  onReload: () => void;
}) {
  const [weight, setWeight] = useState(
    item.weight_g ? String(item.weight_g) : '',
  );
  const parsed = Number(weight.replace(',', '.'));
  const valid =
    /^\d+(?:[.,]\d+)?$/.test(weight.trim()) &&
    parsed >= 0.01 &&
    parsed <= 10000;
  return (
    <Screen edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View className="min-h-[60px] flex-row items-center gap-ui-sm border-b border-brand-border bg-brand-surface px-ui-md">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quay lại chi tiết bữa"
            disabled={busy}
            onPress={onBack}
            className="w-ui-minTouchTarget h-ui-minTouchTarget items-center justify-center"
          >
            <ChevronLeft size={19} color={colors.text} />
          </Pressable>
          <Text className="flex-1 text-ui-titleMd text-brand-text">
            Ghi nhận khẩu phần
          </Text>
        </View>
        <ScrollView
          contentContainerClassName="p-ui-md gap-ui-md"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {blockedReason ? (
            <Alert tone="warning" message={blockedReason} />
          ) : null}
          {error ? (
            <View className="gap-ui-xs">
              <Alert tone="error" message={error} />
              <Button variant="text" onPress={onReload} disabled={busy}>
                Tải lại trạng thái
              </Button>
            </View>
          ) : null}
          <Card className="gap-ui-sm">
            <Text className="text-ui-labelSm text-brand-primary">
              {combined ? 'Khẩu phần tổng hợp' : 'Món trong kế hoạch'}
            </Text>
            <Text className="text-ui-titleMd text-brand-text">
              {portionName(item)}
            </Text>
            <PlanPortionReference item={item} />
            {combined ? (
              <Text className="text-ui-bodySm text-brand-mutedText">
                Nhập khối lượng của cả khẩu phần này, gồm tất cả thành phần;
                không nhập riêng từng nguyên liệu.
              </Text>
            ) : null}
          </Card>
          <Card className="gap-ui-sm">
            <TextField
              label="Khối lượng thực tế đã ăn (gram)"
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              editable={!busy && !blockedReason}
              maxLength={12}
              error={
                weight && !valid
                  ? 'Nhập khối lượng từ 0,01 đến 10.000 gram.'
                  : undefined
              }
            />
            {typeof item.weight_g === 'number' && item.weight_g > 0 ? (
              <View className="flex-row gap-ui-xs">
                {[0.5, 1, 1.25].map(ratio => {
                  const grams = Math.round(item.weight_g! * ratio * 100) / 100;
                  return (
                    <Button
                      key={ratio}
                      size="small"
                      variant="outline"
                      className="flex-1 px-ui-xs"
                      disabled={busy || !!blockedReason}
                      onPress={() => setWeight(String(grams))}
                    >{`${ratio * 100}% (${grams}g)`}</Button>
                  );
                })}
              </View>
            ) : null}
          </Card>
          <Card className="gap-ui-sm">
            <Text className="text-ui-titleMd text-brand-text">
              Ước tính theo lượng đã nhập
            </Text>
            <Text className="text-ui-labelSm text-brand-mutedText">
              Khối lượng: {amount(valid ? parsed : null, 'g')}
            </Text>
            <MealNutrition values={scalePortion(item, valid ? parsed : 0)} />
            <Text className="text-ui-labelSm text-brand-mutedText">
              Tính theo tỷ lệ khối lượng so với khẩu phần gốc. Kết quả lưu cuối
              cùng do máy chủ tính.
            </Text>
          </Card>
        </ScrollView>
        <View className="border-t border-brand-border bg-brand-surface p-ui-md gap-ui-sm">
          <Text className="text-ui-labelSm text-brand-mutedText">
            Lưu xong sẽ cập nhật Nhật ký và quay về chi tiết bữa. Mỗi khẩu phần
            được ghi một lần.
          </Text>
          <Button
            fullWidth
            loading={busy}
            disabled={!valid || !!blockedReason}
            onPress={async () => {
              Keyboard.dismiss();
              if (await onConfirm(parsed)) onBack();
            }}
          >
            Xác nhận đã ăn
          </Button>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
}
