import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Screen } from '../components';
import { HeaderActions } from './components';
import type { LayoutActions } from './layout.types';

export function HomeLayout({ title, children, actions }: { title: string; children: ReactNode; actions?: LayoutActions }) {
  return <Screen edges={['top']} className="bg-[#F8FAF8]"><View className="flex-1"><View className="min-h-[66px] flex-row items-center justify-between px-6"><Text className="flex-1 text-[22px] font-extrabold text-[#24312B]">{title}</Text><HeaderActions {...actions} /></View>{children}</View></Screen>;
}
