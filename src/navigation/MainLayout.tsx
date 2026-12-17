import { useEffect, useState } from 'react';
import { LayoutAnimation, Platform, Text, UIManager, View } from 'react-native';
import { useTranslation } from '../core/i18n/I18nProvider';
import { ChatScreen } from '../features/chat/screens';
import { DiaryScreen } from '../features/diary/screens';
import { useNotifications } from '../features/notifications/hooks/useNotifications';
import { NotificationScreen } from '../features/notifications/screens';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { ScanScreen } from '../features/scan/screens';
import { ScheduleScreen } from '../features/schedule/screens';
import {
  ChatLayout,
  HomeLayout,
  SettingsLayout,
  StandardLayout,
} from '../layouts';
import { BottomNavigation, type MainTab } from '../layouts/components';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
)
  UIManager.setLayoutAnimationEnabledExperimental(true);

export function MainLayout({
  onLogout,
  onOpenChat,
  onOpenNotifications,
  openNotifications = false,
  onNotificationsOpened,
  unreadNotificationCount = 0,
}: {
  onLogout: () => void;
  onOpenChat?: () => void;
  onOpenNotifications?: () => void;
  openNotifications?: boolean;
  onNotificationsOpened?: () => void;
  unreadNotificationCount?: number;
}) {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showScan, setShowScan] = useState(false);
  const [scheduleSubscreen, setScheduleSubscreen] = useState(false);
  const [scheduleEntry, setScheduleEntry] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showConversations, setShowConversations] = useState(false);
  const { t } = useTranslation();
  const notifications = useNotifications();
  useEffect(() => {
    if (!openNotifications) return;
    setShowNotifications(true);
    onNotificationsOpened?.();
  }, [onNotificationsOpened, openNotifications]);
  const actions = {
    onChat: onOpenChat ?? (() => setShowChat(true)),
    onNotifications: onOpenNotifications ?? (() => setShowNotifications(true)),
    unreadCount: unreadNotificationCount || notifications.unreadCount,
  };
  const title = showSettings
    ? t('Cài đặt')
    : showNotifications
    ? t('Thông báo')
    : t(
        activeTab === 'home'
          ? 'Hôm nay'
          : activeTab === 'diary'
          ? 'Nhật ký'
          : showScan
          ? 'Quét món ăn'
          : activeTab === 'plans'
          ? 'Kế hoạch'
          : 'Cá nhân',
      );
  const content = showChat ? (
    <ChatScreen
      onBack={() => setShowChat(false)}
      showConversations={showConversations}
      onConversationsChange={setShowConversations}
    />
  ) : showSettings ? (
    <SettingsScreen onPasswordChanged={onLogout} />
  ) : showNotifications ? (
    <NotificationScreen state={notifications} />
  ) : showScan ? (
    <ScanScreen />
  ) : activeTab === 'profile' ? (
    <ProfileScreen
      onLogout={onLogout}
      onOpenSettings={() => setShowSettings(true)}
    />
  ) : activeTab === 'diary' ? (
    <DiaryScreen />
  ) : activeTab === 'plans' ? (
    <ScheduleScreen
      key={scheduleEntry}
      onOpenChat={actions.onChat}
      onSubscreenChange={setScheduleSubscreen}
      onEditProfile={() => {
        setScheduleSubscreen(false);
        setActiveTab('profile');
      }}
    />
  ) : (
    <View className="flex-1 justify-center px-6">
      <Text className="text-3xl font-bold text-[#24312B]">{title}</Text>
    </View>
  );

  const handleTabChange = (tab: MainTab) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setShowChat(false);
    setShowSettings(false);
    setShowNotifications(false);
    setShowConversations(false);
    setShowScan(false);
    setScheduleSubscreen(false);
    // Pressing the plans tab also leaves any historical plan being viewed.
    if (tab === 'plans') setScheduleEntry(value => value + 1);
    setActiveTab(tab);
  };
  return (
    <View className="flex-1 bg-[#F8FAF8]">
      <View className="flex-1">
        {showChat ? (
          <ChatLayout
            title="Bero AI"
            onBack={() => setShowChat(false)}
            onConversations={() => setShowConversations(true)}
          >
            {content}
          </ChatLayout>
        ) : showSettings ? (
          <SettingsLayout title={title} onBack={() => setShowSettings(false)}>
            {content}
          </SettingsLayout>
        ) : showNotifications ? (
          <StandardLayout
            title={title}
            onBack={() => setShowNotifications(false)}
          >
            {content}
          </StandardLayout>
        ) : activeTab === 'home' && !showScan ? (
          <HomeLayout title={title} actions={actions}>
            {content}
          </HomeLayout>
        ) : activeTab === 'plans' && !showScan ? (
          content
        ) : (
          <StandardLayout
            title={showScan ? t('Quét món ăn') : title}
            actions={actions}
            onBack={showScan ? () => setShowScan(false) : undefined}
          >
            {content}
          </StandardLayout>
        )}
      </View>
      {!showSettings &&
      !showChat &&
      !showNotifications &&
      !(activeTab === 'plans' && scheduleSubscreen) ? (
        <BottomNavigation
          activeTab={showScan ? null : activeTab}
          onChange={handleTabChange}
          onScan={() => setShowScan(true)}
        />
      ) : null}
    </View>
  );
}
