import { useEffect, useState } from 'react';
import { LayoutAnimation, Platform, Text, UIManager, View } from 'react-native';
import { useTranslation } from '../core/i18n/I18nProvider';
import { ChatScreen } from '../features/chat/screens';
import { DiaryScreen } from '../features/diary/screens';
import { useNotifications } from '../features/notifications/hooks/useNotifications';
import { NotificationScreen } from '../features/notifications/screens';
import { ProfileScreen } from '../features/profile/screens/ProfileScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { ChangePasswordScreen } from '../features/settings/screens/ChangePasswordScreen';
import { ScanScreen } from '../features/scan/screens';
import { ScheduleScreen } from '../features/schedule/screens';
import { HomeScreen } from '../features/home/screens';
import { StatisticsScreen } from '../features/statistics/screens';
import {
  ChatLayout,
  HomeLayout,
  SettingsLayout,
  StandardLayout,
} from '../layouts';
import { BottomNavigation, type MainTab } from '../layouts/components';
import type { NutritionPlan } from '../core/services';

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
  userName,
}: {
  onLogout: () => void;
  onOpenChat?: () => void;
  onOpenNotifications?: () => void;
  openNotifications?: boolean;
  onNotificationsOpened?: () => void;
  unreadNotificationCount?: number;
  userName?: string | null;
}) {
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [showScan, setShowScan] = useState(false);
  const [showScanCamera, setShowScanCamera] = useState(false);
  const [scheduleSubscreen, setScheduleSubscreen] = useState(false);
  const [diarySubscreen, setDiarySubscreen] = useState(false);
  const [scheduleInitialDate, setScheduleInitialDate] = useState<
    string | undefined
  >(undefined);
  const [scheduleInitialPlan, setScheduleInitialPlan] =
    useState<NutritionPlan | undefined>(undefined);
  const [scheduleInitialMealIndex, setScheduleInitialMealIndex] = useState(0);
  const [scheduleInitialWorkoutIndex, setScheduleInitialWorkoutIndex] = useState<number | undefined>(undefined);
  const [scheduleInitialPage, setScheduleInitialPage] = useState<
    'main' | 'setup' | 'meal'
  >('main');
  const [diaryInitialTab, setDiaryInitialTab] = useState<'meals' | 'workouts'>(
    'meals',
  );
  const [diaryOpenFoodSearch, setDiaryOpenFoodSearch] = useState(false);
  const [diaryOpenWorkoutLibrary, setDiaryOpenWorkoutLibrary] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showStatistics, setShowStatistics] = useState(false);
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
  const title = showChangePassword
    ? t('Đổi mật khẩu')
    : showSettings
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
  const content = showStatistics ? (
    <StatisticsScreen onOpenDiary={() => { setShowStatistics(false); setDiaryInitialTab('meals'); setActiveTab('diary'); }} />
  ) : showChat ? (
    <ChatScreen
      onBack={() => setShowChat(false)}
      onPlanSaved={plan => {
        setShowChat(false);
        setShowConversations(false);
        setScheduleInitialDate(plan.date_from);
        setScheduleInitialPlan(plan);
        setScheduleInitialPage('main');
        setScheduleInitialWorkoutIndex(undefined);
        setScheduleSubscreen(false);
        setActiveTab('plans');
      }}
      showConversations={showConversations}
      onConversationsChange={setShowConversations}
    />
  ) : showChangePassword ? (
    <ChangePasswordScreen onChanged={onLogout} />
  ) : showSettings ? (
    <SettingsScreen onOpenChangePassword={() => setShowChangePassword(true)} />
  ) : showNotifications ? (
    <NotificationScreen state={notifications} />
  ) : showScan ? (
    <ScanScreen onCameraVisibilityChange={setShowScanCamera} />
  ) : activeTab === 'profile' ? (
    <ProfileScreen
      onLogout={onLogout}
      onChangePassword={() => setShowChangePassword(true)}
      onOpenStats={() => setShowStatistics(true)}
      onOpenSettings={() => setShowSettings(true)}
    />
  ) : activeTab === 'diary' ? (
    <DiaryScreen
      initialTab={diaryInitialTab}
      openFoodSearch={diaryOpenFoodSearch}
      openWorkoutLibrary={diaryOpenWorkoutLibrary}
      onSubscreenChange={open => {
        setDiarySubscreen(open);
        if (!open) {
          setDiaryOpenFoodSearch(false);
          setDiaryOpenWorkoutLibrary(false);
        }
      }}
      onOpenPlan={targetDate => {
        setDiarySubscreen(false);
        setScheduleInitialDate(targetDate);
        setActiveTab('plans');
      }}
    />
  ) : activeTab === 'plans' ? (
    <ScheduleScreen
      initialDate={scheduleInitialDate}
      initialPlan={scheduleInitialPlan}
      initialPage={scheduleInitialPage}
      initialMealIndex={scheduleInitialMealIndex}
      initialWorkoutIndex={scheduleInitialWorkoutIndex}
      onOpenChat={actions.onChat}
      onSubscreenChange={setScheduleSubscreen}
      onEditProfile={() => {
        setScheduleSubscreen(false);
        setActiveTab('profile');
      }}
    />
  ) : activeTab === 'home' ? (
    <HomeScreen
      userName={userName}
      onOpenDiary={() => {
        setDiaryInitialTab('meals');
        setDiaryOpenFoodSearch(false);
        setDiaryOpenWorkoutLibrary(false);
        setActiveTab('diary');
      }}
      onOpenFoodSearch={() => {
        setDiaryInitialTab('meals');
        setDiaryOpenFoodSearch(true);
        setDiaryOpenWorkoutLibrary(false);
        setActiveTab('diary');
      }}
      onOpenSchedule={() => setActiveTab('plans')}
      onOpenScan={() => setShowScan(true)}
      onOpenAiPlan={() => {
        setScheduleInitialPage('setup');
        setActiveTab('plans');
      }}
      onOpenNextMeal={date => {
        setScheduleInitialDate(date);
        setScheduleInitialPlan(undefined);
        setScheduleInitialMealIndex(0);
        setScheduleInitialWorkoutIndex(undefined);
        setScheduleInitialPage('meal');
        setActiveTab('plans');
      }}
      onOpenNextWorkout={date => {
        setScheduleInitialDate(date);
        setScheduleInitialPlan(undefined);
        setScheduleInitialWorkoutIndex(0);
        setScheduleInitialPage('main');
        setActiveTab('plans');
      }}
      onOpenWorkout={() => {
        setDiaryInitialTab('workouts');
        setDiaryOpenWorkoutLibrary(false);
        setActiveTab('diary');
      }}
      onOpenWorkoutLibrary={() => {
        setDiaryInitialTab('workouts');
        setDiaryOpenWorkoutLibrary(true);
        setActiveTab('diary');
      }}
      onOpenStats={() => setShowStatistics(true)}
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
    setShowChangePassword(false);
    setShowNotifications(false);
    setShowStatistics(false);
    setShowConversations(false);
    setShowScan(false);
    setShowScanCamera(false);
    setScheduleSubscreen(false);
    setDiarySubscreen(false);
    if (tab !== 'plans') {
      setScheduleInitialDate(undefined);
      setScheduleInitialPlan(undefined);
      setScheduleInitialWorkoutIndex(undefined);
      setScheduleInitialMealIndex(0);
      setScheduleInitialPage('main');
    }
    if (tab === 'diary') {
      setDiaryInitialTab('meals');
      setDiaryOpenFoodSearch(false);
      setDiaryOpenWorkoutLibrary(false);
    }
    setActiveTab(tab);
  };
  return (
    <View className="flex-1 bg-[#FAFAF8]">
      <View className="flex-1">
        {showStatistics ? (
          <StandardLayout title="Thống kê" onBack={() => setShowStatistics(false)}>
            {content}
          </StandardLayout>
        ) : showChat ? (
          <ChatLayout
            title="Bero AI"
            onBack={() => setShowChat(false)}
            onConversations={() => setShowConversations(true)}
          >
            {content}
          </ChatLayout>
        ) : showChangePassword ? (
          <SettingsLayout title={title} onBack={() => setShowChangePassword(false)}>
            {content}
          </SettingsLayout>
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
          <HomeLayout title={t('Hôm nay')} actions={actions}>
            {content}
          </HomeLayout>
        ) : (activeTab === 'plans' || activeTab === 'diary') && !showScan ? (
          content
        ) : (
          <StandardLayout
            title={showScan ? t('Quét món ăn') : title}
            actions={actions}
            headerVisible={!showScanCamera}
            onBack={
              showScan
                ? () => {
                    setShowScan(false);
                    setShowScanCamera(false);
                  }
                : undefined
            }
          >
            {content}
          </StandardLayout>
        )}
      </View>
      {!showSettings &&
      !showChangePassword &&
      !showChat &&
      !showNotifications &&
      !showStatistics &&
      !(activeTab === 'plans' && scheduleSubscreen) &&
      !(activeTab === 'diary' && diarySubscreen) ? (
        <BottomNavigation
          activeTab={showScan ? null : activeTab}
          onChange={handleTabChange}
          onScan={() => setShowScan(true)}
        />
      ) : null}
    </View>
  );
}
