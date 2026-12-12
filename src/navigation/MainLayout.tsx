import { useState } from 'react';
import { LayoutAnimation, Platform, Text, UIManager, View } from 'react-native';
import { useTranslation } from '../core/i18n/I18nProvider';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { ChatScreen } from '../features/chat/screens';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { ChatLayout, HomeLayout, SettingsLayout, StandardLayout } from '../layouts';
import { BottomNavigation, type MainTab } from '../layouts/components';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
  const [showChat, setShowChat] = useState(false);
  const { t } = useTranslation();
  const actions = { onChat: onOpenChat ?? (() => setShowChat(true)), onNotifications: onOpenNotifications, unreadCount: unreadNotificationCount };
  const title = showSettings ? t('Cài đặt') : t(activeTab === 'home' ? 'Trang chủ' : activeTab === 'diary' ? 'Nhật ký' : activeTab === 'scan' ? 'Quét món ăn' : activeTab === 'stats' ? 'Thống kê' : 'Hồ sơ');

  const content = showChat ? <ChatScreen onBack={() => setShowChat(false)} /> : showSettings ? <SettingsScreen onPasswordChanged={onLogout} /> : activeTab === 'profile' ? <ProfileScreen onLogout={onLogout} onOpenSettings={() => setShowSettings(true)} /> : <View className="flex-1 justify-center px-6"><Text className="text-3xl font-bold text-[#24312B]">{title}</Text></View>;

  const handleTabChange = (tab: MainTab) => {
    if (showChat || showSettings || tab === activeTab) {
      setShowChat(false);
      setShowSettings(false);
      return;
    }

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveTab(tab);
  };

  return <View className="flex-1 bg-[#F8FAF8]">
    <View className="flex-1">
      {showChat ? <ChatLayout title="Bero AI" onBack={() => setShowChat(false)}>{content}</ChatLayout> : showSettings ? <SettingsLayout title={title} onBack={() => setShowSettings(false)}>{content}</SettingsLayout> : activeTab === 'home' ? <HomeLayout title={title} actions={actions}>{content}</HomeLayout> : <StandardLayout title={title} actions={actions}>{content}</StandardLayout>}
    </View>
    {!showSettings && !showChat ? <BottomNavigation activeTab={activeTab} onChange={handleTabChange} /> : null}
  </View>;
}
