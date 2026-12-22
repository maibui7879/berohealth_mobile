import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { STITCH_COLORS } from '../diary-helpers';

export function DiaryHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  backLabel: string;
  onBack: () => void;
  rightSlot?: ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between gap-ui-sm border-b border-[#E3E7E3] bg-[#F8FAF8] px-ui-md pb-ui-sm pt-ui-md">
      <View className="flex-1 flex-row items-center gap-ui-sm">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          onPress={onBack}
          className="h-ui-minTouchTarget w-ui-minTouchTarget shrink-0 items-center justify-center rounded-ui-md border border-[#E3E7E3] bg-white active:bg-[#EEF6F0]"
        >
          <ChevronLeft size={20} color={STITCH_COLORS.text} />
        </Pressable>
        <View className="min-w-0 flex-1">
          <Text
            numberOfLines={1}
            className="text-ui-headlineMd text-[#24312B]"
          >
            {title}
          </Text>
          {subtitle ? (
            <Text
              numberOfLines={1}
              className="text-ui-bodySm text-[#667085]"
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {rightSlot ? <View className="shrink-0">{rightSlot}</View> : null}
    </View>
  );
}
