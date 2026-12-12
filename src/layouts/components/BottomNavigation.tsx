import { BarChart3, BookOpen, Camera, House, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../components';

export type MainTab = 'home' | 'diary' | 'scan' | 'stats' | 'profile';
const tabs: Array<{ key: MainTab; label: string; icon: LucideIcon }> = [
  { key: 'home', label: 'Trang chủ', icon: House }, { key: 'diary', label: 'Nhật ký', icon: BookOpen }, { key: 'scan', label: 'Quét món ăn', icon: Camera }, { key: 'stats', label: 'Thống kê', icon: BarChart3 }, { key: 'profile', label: 'Hồ sơ', icon: User },
];

export function BottomNavigation({ activeTab, onChange }: { activeTab: MainTab; onChange: (tab: MainTab) => void }) {
  return <SafeAreaView edges={['bottom']} className="border-t border-[#E3E7E3] bg-white px-4 pt-2"><View className="h-[76px] flex-row items-end justify-between">{tabs.map(tab => { const active = activeTab === tab.key; const Icon = tab.icon; const scan = tab.key === 'scan'; return <Pressable key={tab.key} accessibilityLabel={tab.label} accessibilityRole="tab" accessibilityState={{ selected: active }} onPress={() => onChange(tab.key)} className={`min-h-14 flex-1 items-center justify-end rounded-lg pb-2 active:opacity-70 ${scan ? '-mt-6' : ''}`}>{scan ? <View className="h-[58px] w-[58px] items-center justify-center rounded-full border-[5px] border-[#F8FAF8] bg-[#226B4D]"><Icon size={25} color={colors.surface} strokeWidth={2} /></View> : <Icon size={23} color={active ? colors.primary : colors.mutedText} strokeWidth={2} />}<Text className={`mt-1 text-[10px] ${active ? 'font-bold text-[#226B4D]' : 'font-medium text-[#667085]'}`}>{tab.label}</Text></Pressable>; })}</View></SafeAreaView>;
}
