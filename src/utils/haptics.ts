import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Petit feedback haptique (vibration)
 * Seulement sur mobile, silencieux sur web
 */
export const lightHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch (error) {
    // Silencieux
  }
};

export const mediumHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch (error) {
    // Silencieux
  }
};

export const successHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch (error) {
    // Silencieux
  }
};

export const errorHaptic = () => {
  if (Platform.OS === 'web') return;
  try {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch (error) {
    // Silencieux
  }
};