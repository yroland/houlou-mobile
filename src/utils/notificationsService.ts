// ============ FILTRER LES WARNINGS EXPO GO ============
// Cache le warning "Push notifications removed from Expo Go"
// AVANT les imports (car le warning est émis au chargement)
const originalWarn = console.warn;
const originalError = console.error;

console.warn = (...args: any[]) => {
  const msg = args[0];
  if (
    typeof msg === 'string' &&
    (msg.includes('expo-notifications') ||
     msg.includes('development build') ||
     msg.includes('not fully supported'))
  ) {
    return;
  }
  originalWarn(...args);
};

console.error = (...args: any[]) => {
  const msg = args[0];
  if (
    typeof msg === 'string' &&
    (msg.includes('Android Push notifications') ||
     msg.includes('development build') ||
     msg.includes('remote notifications'))
  ) {
    return;
  }
  originalError(...args);
};

// ============ IMPORTS ============
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// ============ DÉTECTION EXPO GO ============
const isExpoGo = Constants.appOwnership === 'expo';

// ============ CONFIGURATION ============
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

// ============ DEMANDER PERMISSIONS + OBTENIR TOKEN ============
export const registerForPushNotifications = async (): Promise<string | null> => {
  try {
    console.log('🔔 Demande de permission notifications...');

    if (!Device.isDevice) {
      console.warn('⚠️ Notifications push nécessitent un appareil physique');
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('❌ Permission notifications refusée');
      return null;
    }

    console.log('✅ Permission accordée');

    // Configuration Android (canaux)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'HOULOU',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF8C42',
        sound: 'default',
      });

      await Notifications.setNotificationChannelAsync('urgent', {
        name: 'Commandes urgentes',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500, 200, 500],
        lightColor: '#C62828',
        sound: 'default',
      });
    }

    // ============ SKIP PUSH REMOTE SI EXPO GO ============
    if (isExpoGo) {
      console.log('ℹ️ Expo Go détecté → Notifications LOCALES uniquement');
      return 'LOCAL_ONLY';
    }

    // Token Expo (UNIQUEMENT en dev build)
    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ||
      Constants.easConfig?.projectId;

    if (!projectId) {
      console.warn('⚠️ Pas de projectId EAS → Push remote désactivé');
      return 'LOCAL_ONLY';
    }

    const token = (
      await Notifications.getExpoPushTokenAsync({ projectId })
    ).data;

    console.log('🎯 Push Token obtenu:', token);
    return token;
  } catch (err: any) {
    console.error('❌ Erreur registerForPush:', err.message);
    return 'LOCAL_ONLY';
  }
};

// ============ ENVOYER UNE NOTIFICATION (PUSH REMOTE) ============
export const sendPushNotification = async (
  expoPushToken: string,
  title: string,
  body: string,
  data?: any
): Promise<boolean> => {
  try {
    if (expoPushToken === 'LOCAL_ONLY') {
      console.log('ℹ️ Push remote désactivé (Expo Go)');
      return false;
    }

    console.log('📤 Envoi notification push:', title);

    const message = {
      to: expoPushToken,
      sound: 'default',
      title,
      body,
      data: data || {},
      priority: 'high',
      channelId: 'default',
    };

    const response = await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();
    console.log('✅ Push envoyé:', result);
    return response.ok;
  } catch (err: any) {
    console.error('❌ Erreur envoi push:', err.message);
    return false;
  }
};

// ============ NOTIFICATIONS LOCALES ============
export const sendLocalNotification = async (
  title: string,
  body: string,
  data?: any
): Promise<void> => {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data || {},
        sound: 'default',
      },
      trigger: null,
    });
    console.log('✅ Notification locale:', title);
  } catch (err: any) {
    console.error('❌ Erreur notif locale:', err.message);
  }
};

// ============ CLEAR ============
export const clearAllNotifications = async (): Promise<void> => {
  try {
    await Notifications.dismissAllNotificationsAsync();
    await Notifications.setBadgeCountAsync(0);
    console.log('✅ Notifications effacées');
  } catch (err: any) {
    console.error('❌ Erreur clear:', err.message);
  }
};

// ============ LISTENERS ============
export const addNotificationReceivedListener = (
  callback: (notification: Notifications.Notification) => void
): Notifications.Subscription => {
  return Notifications.addNotificationReceivedListener(callback);
};

export const addNotificationResponseListener = (
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.Subscription => {
  return Notifications.addNotificationResponseReceivedListener(callback);
};