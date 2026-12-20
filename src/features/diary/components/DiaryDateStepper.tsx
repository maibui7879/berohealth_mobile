import { Pressable, Text, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  STITCH_COLORS,
  formatDateFullVN,
  shiftIsoDate,
} from '../diary-helpers';

export function DiaryDateStepper({
  value,
  maxDate,
  onChange,
}: {
  value: string;
  maxDate?: string;
  onChange: (nextIso: string) => void;
}) {
  const canGoNext = !maxDate || value < maxDate;

  return (
    <View className="min-h-ui-minTouchTarget flex-row items-center rounded-ui-sm border border-[#E3E7E3] bg-[#F8FAF8] px-ui-xs">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ngày trước"
        onPress={() => onChange(shiftIsoDate(value, -1))}
        className="h-9 w-9 items-center justify-center rounded-ui-sm active:bg-[#EEF6F0]"
      >
        <ChevronLeft size={16} color={STITCH_COLORS.text} />
      </Pressable>
      <Text className="px-ui-sm text-ui-bodySm font-medium text-[#24312B]">
        {formatDateFullVN(value)}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ngày sau"
        disabled={!canGoNext}
        onPress={() => {
          if (canGoNext) onChange(shiftIsoDate(value, 1));
        }}
        className={`h-9 w-9 items-center justify-center rounded-ui-sm ${
          canGoNext ? 'active:bg-[#EEF6F0]' : 'opacity-35'
        }`}
      >
        <ChevronRight size={16} color={STITCH_COLORS.text} />
      </Pressable>
    </View>
  );
}
