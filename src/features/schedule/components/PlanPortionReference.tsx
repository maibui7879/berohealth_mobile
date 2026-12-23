import { Text, View } from 'react-native';
import type { PlanPortion } from '../meal-display';
import { mealAmount as amount, portionKcal } from '../meal-display';

function MacroValue({
  label,
  value,
}: {
  label: string;
  value: number | null | undefined;
}) {
  return (
    <View className="flex-1 gap-ui-xs">
      <Text className="text-ui-labelSm text-brand-mutedText">{label}</Text>
      <Text className="text-ui-bodyMd font-semibold text-brand-text">
        {amount(value, 'g')}
      </Text>
    </View>
  );
}

export function PlanPortionReference({ item }: { item: PlanPortion }) {
  return (
    <View className="gap-ui-sm rounded-ui-sm bg-brand-background p-ui-sm">
      <View className="gap-ui-xs">
        <Text className="text-ui-labelSm text-brand-mutedText">
          Khẩu phần tham chiếu
        </Text>
        <Text className="text-ui-bodyMd font-semibold text-brand-text">
          {amount(item.weight_g, 'g')} · {amount(portionKcal(item), 'kcal')}
        </Text>
      </View>
      <View className="flex-row gap-ui-sm border-t border-brand-border pt-ui-sm">
        <MacroValue label="Đạm" value={item.protein_g} />
        <MacroValue label="Tinh bột" value={item.carbs_g} />
        <MacroValue label="Chất béo" value={item.fat_g} />
      </View>
    </View>
  );
}
