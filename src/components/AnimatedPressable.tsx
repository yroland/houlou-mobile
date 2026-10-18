import React, { useRef } from 'react';
import { 
  Animated, Pressable, StyleProp, ViewStyle 
} from 'react-native';
import { lightHaptic } from '../utils/haptics';

type Props = {
  onPress: () => void;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  haptic?: boolean;          // Vibration au tap (true par défaut)
  scaleTo?: number;          // Scale au press (0.85 par défaut)
  disabled?: boolean;
};

export default function AnimatedPressable({
  onPress,
  children,
  style,
  haptic = true,
  scaleTo = 0.85,
  disabled = false,
}: Props) {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: scaleTo,
      friction: 6,
      tension: 200,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1.08,
        friction: 4,
        tension: 250,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        tension: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handlePress = () => {
    if (disabled) return;
    if (haptic) lightHaptic();
    onPress();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      disabled={disabled}
    >
      <Animated.View
        style={[
          style,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}