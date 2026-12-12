import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { Screen, colors } from '../components';
import { HeaderActions } from './components';
import type { LayoutActions } from './layout.types';

export function BaseLayout({ title, children, onBack, actions }: { title: string; children: ReactNode; onBack?: () => void; actions?: LayoutActions }) {
  return <Screen edges={['top']} className="bg-[#F8FAF8]"><View className="flex-1"><View className="min-h-[66px] flex-row items-center px-6"><Pressable accessibilityLabel="Quay lại" accessibilityRole="button" hitSlop={6} onPress={onBack} className="h-11 w-11 justify-center">{onBack ? <ChevronLeft size={24} color={colors.text} /> : null}</Pressable><Text className="flex-1 text-center text-[22px] font-extrabold text-[#24312B]">{title}</Text><HeaderActions {...actions} /></View>{children}</View></Screen>;
}
