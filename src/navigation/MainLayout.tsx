import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  BarChart3,
  BookOpen,
  Camera,
  ChevronLeft,
  House,
  Settings,
  User,
  type LucideIcon,
} from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Screen, colors, radii, spacing } from '../components';
import { useTranslation } from '../core/i18n/I18nProvider';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';

type TabKey = 'home' | 'diary' | 'scan' | 'stats' | 'profile';

const tabs: Array<{ key: TabKey; label: string; icon: LucideIcon }> = [
  { key: 'home', label: 'Trang chủ', icon: House },
  { key: 'diary', label: 'Nhật ký', icon: BookOpen },
  { key: 'scan', label: 'Quét món ăn', icon: Camera },
  { key: 'stats', label: 'Thống kê', icon: BarChart3 },
  { key: 'profile', label: 'Hồ sơ', icon: User },
];

export function MainLayout({ onLogout }: { onLogout: () => void }) {
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [showSettings, setShowSettings] = useState(false);
  const { t } = useTranslation();
  const activeTitle = showSettings
    ? t('Cài đặt')
    : t(tabs.find(tab => tab.key === activeTab)?.label ?? 'Trang chủ');

  return (
    <Screen edges={['top']} style={styles.screen}>
      <View style={styles.content}>
        <View style={styles.header}>
          {showSettings ? (
            <Pressable
              accessibilityLabel={t('Quay lại hồ sơ')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setShowSettings(false)}
              style={styles.backButton}
            >
              <ChevronLeft size={24} color={colors.text} />
            </Pressable>
          ) : (
            <View style={styles.backButton} />
          )}
          <Text style={styles.sectionTitle}>{activeTitle}</Text>
          {activeTab === 'profile' && !showSettings ? (
            <Pressable
              accessibilityLabel={t('Cài đặt')}
              accessibilityRole="button"
              hitSlop={8}
              onPress={() => setShowSettings(true)}
              style={styles.headerAction}
            >
              <Settings size={21} color={colors.primary} />
            </Pressable>
          ) : (
            <View style={styles.headerAction} />
          )}
        </View>

        {showSettings ? (
          <SettingsScreen onPasswordChanged={onLogout} />
        ) : activeTab === 'profile' ? (
          <ProfileScreen
            onLogout={onLogout}
            onOpenSettings={() => setShowSettings(true)}
          />
        ) : (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderTitle}>{activeTitle}</Text>
          </View>
        )}
      </View>

      <SafeAreaView edges={['bottom']} style={styles.navWrap}>
        <View style={styles.nav}>
          {tabs.map(tab => {
            const isActive = activeTab === tab.key && !showSettings;
            const isScan = tab.key === 'scan';

            return (
              <Pressable
                key={tab.key}
                accessibilityLabel={t(tab.label)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                onPress={() => {
                  setShowSettings(false);
                  setActiveTab(tab.key);
                }}
                style={({ pressed }) => [
                  styles.navItem,
                  isScan && styles.scanItem,
                  pressed && styles.pressed,
                ]}
              >
                {isScan ? (
                  <View
                    style={[
                      styles.scanButton,
                      isActive && styles.scanButtonActive,
                    ]}
                  >
                    <Camera size={27} color={colors.surface} strokeWidth={2} />
                  </View>
                ) : (
                  <tab.icon
                    size={25}
                    color={isActive ? colors.primary : colors.mutedText}
                    strokeWidth={2}
                  />
                )}
                <Text
                  style={[styles.navLabel, isActive && styles.navLabelActive]}
                >
                  {t(tab.label)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  header: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
  },
  backButton: {
    width: 36,
    height: 40,
    justifyContent: 'center',
  },
  headerAction: {
    width: 36,
    height: 40,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  sectionTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    paddingBottom: 80,
    paddingHorizontal: spacing.lg,
  },
  placeholderTitle: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '700',
  },
  navWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  nav: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  navItem: {
    minWidth: 52,
    minHeight: 56,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
    borderRadius: radii.md,
  },
  scanItem: {
    marginTop: -26,
    justifyContent: 'flex-end',
  },
  pressed: {
    opacity: 0.72,
  },
  navLabel: {
    marginTop: 3,
    color: colors.mutedText,
    fontSize: 10,
    fontWeight: '500',
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  scanButton: {
    width: 62,
    height: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 5,
    borderColor: colors.background,
    borderRadius: radii.round,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  scanButtonActive: {
    backgroundColor: colors.primaryPressed,
  },
});
