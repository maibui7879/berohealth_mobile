import { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from '../core/i18n/I18nProvider';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { HomeLayout, SettingsLayout, StandardLayout } from '../layouts';
import { BottomNavigation, type MainTab } from '../layouts/components';

export function MainLayout({
  onLogout,
  onOpenChat,
  onOpenNotifications,
  unreadNotificationCount = 0,
}: {
  onLogout: () => void;
  onOpenChat?: () => void;
  onOpenNotifications?: () => void;
  unreadNotificationCount?: number;
}) {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showSettings, setShowSettings] = useState(false);
  const { t } = useTranslation();
  const actions = { onChat: onOpenChat, onNotifications: onOpenNotifications, unreadCount: unreadNotificationCount };
  const title = showSettings ? t('Cài đặt') : t(activeTab === 'home' ? 'Trang chủ' : activeTab === 'diary' ? 'Nhật ký' : activeTab === 'scan' ? 'Quét món ăn' : activeTab === 'stats' ? 'Thống kê' : 'Hồ sơ');

  const content = showSettings ? <SettingsScreen onPasswordChanged={onLogout} /> : activeTab === 'profile' ? <ProfileScreen onLogout={onLogout} onOpenSettings={() => setShowSettings(true)} /> : <View className="flex-1 justify-center px-6"><Text className="text-3xl font-bold text-[#24312B]">{title}</Text></View>;

  return <View className="flex-1 bg-[#F8FAF8]">
    {showSettings ? <SettingsLayout title={title} onBack={() => setShowSettings(false)}>{content}</SettingsLayout> : activeTab === 'home' ? <HomeLayout title={title} actions={actions}>{content}</HomeLayout> : <StandardLayout title={title} actions={actions}>{content}</StandardLayout>}
    {!showSettings ? <BottomNavigation activeTab={activeTab} onChange={tab => { setActiveTab(tab); setShowSettings(false); }} /> : null}
  </View>;
}
