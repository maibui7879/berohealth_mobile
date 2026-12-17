import {
  BookOpen,
  CalendarDays,
  Camera,
  House,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../components';
import { useTranslation } from '../../core/i18n/I18nProvider';

export type MainTab = 'home' | 'plans' | 'diary' | 'profile';
const tabs: Array<{ key: MainTab; label: string; icon: LucideIcon }> = [
  { key: 'home', label: 'Hôm nay', icon: House },
  { key: 'plans', label: 'Kế hoạch', icon: CalendarDays },
  { key: 'diary', label: 'Nhật ký', icon: BookOpen },
  { key: 'profile', label: 'Cá nhân', icon: User },
];

export function BottomNavigation({
  activeTab,
  onChange,
  onScan,
}: {
  activeTab: MainTab | null;
  onChange: (tab: MainTab) => void;
  onScan: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SafeAreaView
      edges={['bottom']}
      className="border-t border-brand-border bg-brand-surface px-ui-sm"
    >
      <View className="h-[64px] flex-row items-center">
        {tabs.map((tab, index) => {
          const active = activeTab === tab.key;
          const Icon = tab.icon;
          return (
            <View
              key={tab.key}
              className={`flex-1 ${index === 2 ? 'ml-[64px]' : ''}`}
            >
              <Pressable
                accessibilityLabel={t(tab.label)}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                onPress={() => onChange(tab.key)}
                className="h-[56px] items-center justify-center rounded-ui-md active:opacity-70"
              >
                <Icon
                  size={21}
                  color={active ? colors.primary : colors.mutedText}
                  strokeWidth={active ? 2.6 : 1.8}
                />
                <Text
                  numberOfLines={1}
                  className={`mt-1 text-[11px] ${
                    active
                      ? 'font-bold text-brand-primary'
                      : 'font-medium text-brand-mutedText'
                  }`}
                >
                  {t(tab.label)}
                </Text>
              </Pressable>
            </View>
          );
        })}
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0 bottom-2 items-center"
        >
          <Pressable
            accessibilityLabel={t('Chụp ảnh quét món ăn')}
            accessibilityRole="button"
            onPress={onScan}
            className="h-[48px] w-[48px] items-center justify-center rounded-ui-round border-4 border-brand-background bg-brand-primary active:opacity-70"
          >
            <Camera size={22} color={colors.surface} strokeWidth={2.2} />
          </Pressable>
          <Text className="mt-0.5 text-[10px] font-semibold text-brand-primary">
            {t('Quét món')}
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
