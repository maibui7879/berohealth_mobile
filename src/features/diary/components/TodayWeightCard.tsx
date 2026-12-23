import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Pencil, Scale } from 'lucide-react-native';
import { formatWeightKg } from '../../../core/services/weight.service';
import { STITCH_COLORS } from '../diary-helpers';

export function TodayWeightCard({
  weightKg,
  loading,
  onEdit,
}: {
  weightKg: number | null;
  loading: boolean;
  onEdit: () => void;
}) {
  const hasWeight = weightKg !== null;
  return (
    <View className="flex-row items-center gap-ui-sm rounded-ui-lg border border-[#E3E7E3] bg-white p-ui-md">
      <View className="h-11 w-11 shrink-0 items-center justify-center rounded-ui-round bg-[#EEF6F0]">
        <Scale size={20} color={STITCH_COLORS.primary} />
      </View>
      <View className="flex-1 gap-ui-xs">
        <Text className="text-ui-labelSm text-[#667085]">
          Cân nặng hôm nay
        </Text>
        {loading ? (
          <View className="min-h-ui-minTouchTarget justify-center">
            <ActivityIndicator size="small" color={STITCH_COLORS.primary} />
          </View>
        ) : hasWeight ? (
          <Text className="text-ui-titleMd text-[#24312B]">
            {formatWeightKg(weightKg)} kg
          </Text>
        ) : (
          <Text className="text-ui-bodyMd text-[#667085]">
            Chưa ghi cân nặng hôm nay
          </Text>
        )}
      </View>
      <Pressable
        accessibilityLabel={
          hasWeight ? 'Sửa cân nặng hôm nay' : 'Ghi cân nặng hôm nay'
        }
        accessibilityRole="button"
        disabled={loading}
        onPress={onEdit}
        className={`min-h-ui-minTouchTarget flex-row items-center justify-center gap-ui-xs rounded-ui-md px-ui-sm active:opacity-80 ${
          hasWeight ? 'bg-[#EEF6F0]' : 'bg-[#226B4D]'
        } ${loading ? 'opacity-60' : ''}`}
      >
        <Pencil
          size={15}
          color={hasWeight ? STITCH_COLORS.primary : STITCH_COLORS.onPrimary}
        />
        <Text
          className={`text-ui-labelSm ${
            hasWeight ? 'text-[#226B4D]' : 'text-white'
          }`}
        >
          {hasWeight ? 'Sửa' : 'Ghi'}
        </Text>
      </Pressable>
    </View>
  );
}
