import type { LucideIcon } from 'lucide-react-native';
import { Text, View } from 'react-native';
import { colors } from '../../../components';

export type ProfileInfoGridItem = { label: string; value: string; icon: LucideIcon };

export function ProfileInfoGrid({ items }: { items: ProfileInfoGridItem[] }) {
  const rows: ProfileInfoGridItem[][] = [];
  for (let index = 0; index < items.length; index += 2) rows.push(items.slice(index, index + 2));
  return <View className="gap-3">{rows.map((row, rowIndex) => <View key={`row-${rowIndex}`} className="flex-row gap-3">{row.map(item => <View key={item.label} className="min-h-[92px] flex-1 rounded-xl bg-white p-3"><View className="mb-2 h-8 w-8 items-center justify-center rounded-lg bg-[#EAF3ED]"><item.icon size={17} color={colors.primary} strokeWidth={1.8} /></View><Text className="text-xs text-[#718096]" numberOfLines={1}>{item.label}</Text><Text className="mt-1 text-sm font-medium text-[#24312B]" numberOfLines={2}>{item.value}</Text></View>)}</View>)}</View>;
}
