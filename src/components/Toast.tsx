import React, { 
  createContext, useContext, useState, useCallback, 
  useEffect, useRef 
} from 'react';
import { 
  View, Text, StyleSheet, Animated, Dimensions 
} from 'react-native';
import { 
  successHaptic, errorHaptic, lightHaptic 
} from '../utils/haptics';

// ============ TYPES ============
type ToastType = 'success' | 'error' | 'info';

type ToastContextType = {
  showToast: (message: string, type?: ToastType) => void;
};

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const TOAST_DURATION = 2000;   // Durée totale du toast (ms)
const SLIDE_DISTANCE = 150;    // Distance du slide depuis le bas

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  // ============ ANIMATIONS ============
  const slideAnim = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const iconScaleAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  const timeoutRef = useRef<any>(null);

  // ============ SHOW TOAST ============
  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    // Nettoyer le précédent
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    // Reset les animations
    slideAnim.setValue(SLIDE_DISTANCE);
    opacityAnim.setValue(0);
    iconScaleAnim.setValue(0);
    progressAnim.setValue(1);

    setToast({ message, type });

    // Haptic selon le type
    if (type === 'success') successHaptic();
    else if (type === 'error') errorHaptic();
    else lightHaptic();

    // Animation d'entrée : slide-up + fade + icon pop
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 80,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.spring(iconScaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Progress bar qui rétrécit
    Animated.timing(progressAnim, {
      toValue: 0,
      duration: TOAST_DURATION,
      useNativeDriver: false,  // false car on anime la width
    }).start();

    // Auto-dismiss
    timeoutRef.current = setTimeout(() => {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: SLIDE_DISTANCE,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => setToast(null));
    }, TOAST_DURATION);
  }, [slideAnim, opacityAnim, iconScaleAnim, progressAnim]);

  // ============ CLEANUP ============
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // ============ STYLES SELON TYPE ============
  const getColor = (type: ToastType) => {
    switch (type) {
      case 'success': return '#2E7D32';
      case 'error': return '#C62828';
      case 'info': return '#1565C0';
    }
  };

  const getIcon = (type: ToastType) => {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '❌';
      case 'info': return 'ℹ️';
    }
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* ====== TOAST ====== */}
      {toast && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              backgroundColor: getColor(toast.type),
              opacity: opacityAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
          pointerEvents="none"
        >
          {/* Icône qui pop */}
          <Animated.Text
            style={[
              styles.toastIcon,
              { transform: [{ scale: iconScaleAnim }] },
            ]}
          >
            {getIcon(toast.type)}
          </Animated.Text>

          {/* Message */}
          <Text style={styles.toastText} numberOfLines={2}>
            {toast.message}
          </Text>

          {/* Progress bar */}
          <View style={styles.progressBarContainer}>
            <Animated.View
              style={[
                styles.progressBar,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

const styles = StyleSheet.create({
  toastContainer: {
    position: 'absolute',
    bottom: 100,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 12,
    zIndex: 9999,
    overflow: 'hidden',   // Pour la progress bar
    minHeight: 56,
  },
  toastIcon: {
    fontSize: 22,
    marginRight: 12,
  },
  toastText: {
    color: 'white',
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    lineHeight: 20,
  },
  // ✅ Progress bar en bas
  progressBarContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressBar: {
    height: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
});