import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, ViewStyle } from 'react-native';

type Props = {
  count: number;
  style?: ViewStyle;
  showWhenZero?: boolean;    // Afficher le badge même si count = 0
};

export default function AnimatedCartBadge({ 
  count, 
  style, 
  showWhenZero = false 
}: Props) {
  // ✅ Animation scale : 0 → 1.4 → 1
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const prevCount = useRef(count);

  useEffect(() => {
    // Ne pas animer au premier rendu
    if (prevCount.current === count) return;

    // ✅ Effet "pop" uniquement quand le count AUGMENTE
    if (count > prevCount.current) {
      scaleAnim.setValue(0.5);
      Animated.sequence([
        Animated.spring(scaleAnim, {
          toValue: 1.4,
          friction: 4,
          tension: 100,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 5,
          tension: 80,
          useNativeDriver: true,
        }),
      ]).start();
    }

    prevCount.current = count;
  }, [count, scaleAnim]);

  // Ne rien afficher si count = 0 (sauf si showWhenZero)
  if (count === 0 && !showWhenZero) return null;

  return (
    <Animated.View
      style={[
        styles.badge,
        style,
        {
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <Text style={styles.badgeText}>
        {count > 99 ? '99+' : count}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -5,
    right: -10,
    backgroundColor: '#FF8C42',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
});