import { Platform } from 'react-native';
import messaging, {
  type FirebaseMessagingTypes,
} from '@react-native-firebase/messaging';
import notifee, { AndroidImportance, EventType } from '@notifee/react-native';
import { usersService } from '../services/users.service';

export const PUSH_CHANNEL_ID = 'bero-default';

export async function registerPushNotifications(): Promise<() => void> {
  const authorization = await messaging().requestPermission();
  const enabled =
    authorization === messaging.AuthorizationStatus.AUTHORIZED ||
    authorization === messaging.AuthorizationStatus.PROVISIONAL;

  if (!enabled) return () => undefined;

  if (Platform.OS === 'android') {
    await notifee.createChannel({
      id: PUSH_CHANNEL_ID,
      name: 'BeroHealth notifications',
      importance: AndroidImportance.HIGH,
    });
  }

  const token = await messaging().getToken();
  if (token) await usersService.updateDeviceToken(token);

  const unsubscribeToken = messaging().onTokenRefresh(nextToken => {
    void usersService.updateDeviceToken(nextToken);
  });
  const unsubscribeForeground = messaging().onMessage(message =>
    displayForegroundNotification(message),
  );

  return () => {
    unsubscribeToken();
    unsubscribeForeground();
  };
}

export async function displayForegroundNotification(
  message: FirebaseMessagingTypes.RemoteMessage,
) {
  const title = message.notification?.title;
  const body = message.notification?.body;
  if (!title && !body) return;

  await notifee.displayNotification({
    title,
    body,
    data: message.data,
    android: {
      channelId: PUSH_CHANNEL_ID,
      pressAction: { id: 'default' },
      smallIcon: 'ic_launcher',
    },
  });
}

export function getNotificationRoute(
  message: FirebaseMessagingTypes.RemoteMessage | null,
) {
  const route = message?.data?.route;
  return typeof route === 'string' ? route : null;
}

export function registerNotificationOpenHandlers(
  onRoute: (route: string) => void,
): () => void {
  const unsubscribeMessaging = messaging().onNotificationOpenedApp(message => {
    const route = getNotificationRoute(message);
    if (route) onRoute(route);
  });
  const unsubscribeNotifee = notifee.onForegroundEvent(({ type, detail }) => {
    if (type !== EventType.PRESS) return;
    const route = detail.notification?.data?.route;
    if (typeof route === 'string') onRoute(route);
  });
  void messaging()
    .getInitialNotification()
    .then(message => {
      const route = getNotificationRoute(message);
      if (route) onRoute(route);
    });

  return () => {
    unsubscribeMessaging();
    unsubscribeNotifee();
  };
}

export function registerBackgroundPushHandler() {
  messaging().setBackgroundMessageHandler(async () => undefined);
}
