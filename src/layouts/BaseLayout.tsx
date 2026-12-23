import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Screen, colors } from '../components';
import { HeaderActions } from './components';
import type { LayoutActions } from './layout.types';

export function BaseLayout({
  title,
  children,
  onBack,
  actions,
  leftActions,
  headerVisible = true,
}: {
  title: string;
  children: ReactNode;
  onBack?: () => void;
  actions?: LayoutActions;
  leftActions?: ReactNode;
  headerVisible?: boolean;
}) {
  return (
    <Screen
      edges={headerVisible ? ['top'] : []}
      className="bg-[#FAFAF8]"
    >
      <View className="flex-1">
        {headerVisible ? (
          <View className="relative min-h-[66px] flex-row items-center px-6">
            <Pressable
              accessibilityLabel="Quay lại"
              accessibilityRole="button"
              hitSlop={6}
              onPress={onBack}
              className="z-10 h-11 w-11 justify-center"
            >
              {onBack ? <ChevronLeft size={24} color={colors.text} /> : null}
            </Pressable>
            {leftActions ? (
              <View className="z-10 ml-1">{leftActions}</View>
            ) : null}
            <Text
              pointerEvents="none"
              numberOfLines={1}
              className="absolute left-0 right-0 px-20 text-center text-[22px] font-bold text-[#24312B]"
            >
              {title}
            </Text>
            <View className="z-10 ml-auto">
              <HeaderActions {...actions} />
            </View>
          </View>
        ) : null}
        {children}
      </View>
    </Screen>
  );
}
