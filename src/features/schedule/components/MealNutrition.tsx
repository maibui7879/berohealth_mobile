import { Text, View } from 'react-native';
import type { PlanMacroSummary } from '../../../core/services/nutrition.service';

export function MealNutrition({
  values,
}: {
  values?: { kcal?: number | null } & Partial<PlanMacroSummary>;
}) {
  return (
    <View className="flex-row flex-wrap gap-y-ui-sm">
      {(
        [
          ['Năng lượng', values?.kcal, 'kcal'],
          ['Đạm', values?.protein_g, 'g'],
          ['Tinh bột', values?.carbs_g, 'g'],
          ['Chất béo', values?.fat_g, 'g'],
        ] as const
      ).map(([label, value, unit]) => (
        <View key={label} className="w-1/2 pr-ui-sm gap-ui-xs">
          <Text className="text-ui-labelSm text-brand-mutedText">{label}</Text>
          <Text className="text-ui-bodyMd font-semibold text-brand-text">
            {typeof value === 'number' && Number.isFinite(value)
              ? `${value.toLocaleString('vi-VN', {
                  maximumFractionDigits: 2,
                })} ${unit}`
              : 'Chưa có dữ liệu'}
          </Text>
        </View>
      ))}
    </View>
  );
}
