import { BarChart3, BookOpen, Camera, House, User, type LucideIcon } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../components';

export type MainTab = 'home' | 'diary' | 'scan' | 'stats' | 'profile';
const tabs: Array<{ key: MainTab; label: string; icon: LucideIcon }> = [
  { key: 'home', label: 'Trang chủ', icon: House }, { key: 'diary', label: 'Nhật ký', icon: BookOpen }, { key: 'scan', label: 'Quét món ăn', icon: Camera }, { key: 'stats', label: 'Thống kê', icon: BarChart3 }, { key: 'profile', label: 'Hồ sơ', icon: User },
];

export function BottomNavigation({ activeTab, onChange }: { activeTab: MainTab; onChange: (tab: MainTab) => void }) {
  return (
    <SafeAreaView edges={['bottom']} className="border-t border-[#E3E7E3] bg-white px-3">
      <View className="h-[62px] flex-row items-center justify-between">
        {tabs.map(tab => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          const scan = tab.key === 'scan';

          return (
            <Pressable
              key={tab.key}
              accessibilityLabel={tab.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(tab.key)}
              className={`relative h-[56px] flex-1 items-center justify-center rounded-xl active:opacity-70 ${active && !scan ? 'bg-[#EEF6F0]' : ''}`}
            >
              {scan ? (
                <View className="absolute -top-7 h-[56px] w-[56px] items-center justify-center rounded-full border-4 border-[#F8FAF8] bg-[#226B4D]">
                  <Icon size={24} color={colors.surface} strokeWidth={2} />
                </View>
              ) : (
                <Icon size={23} color={active ? colors.primary : colors.mutedText} strokeWidth={2} />
              )}
              <Text className={`${scan ? 'mt-7' : 'mt-1'} text-[10px] ${active ? 'font-bold text-[#226B4D]' : 'font-medium text-[#667085]'}`}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
