import React, { 
  createContext, useContext, useState, useCallback, 
  useEffect, useRef 
} from 'react';
import { 
  View, Text, StyleSheet, Animated 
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

const TOAST_DURATION = 2500;
const SLIDE_DISTANCE = -100; // ✅ On slide depuis le HAUT (valeur négative)

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  // ============ ANIMATIONS ============
  const slideAnim = useRef(new Animated.Value(SLIDE_DISTANCE)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const timeoutRef = useRef<any>(null);

  // ============ SHOW TOAST ============
  const showToast = useCallback((message: string, type: ToastType = 'success') => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);

    slideAnim.setValue(SLIDE_DISTANCE);
    opacityAnim.setValue(0);

    setToast({ message, type });

    if (type === 'success') successHaptic();
    else if (type === 'error') errorHaptic();
    else lightHaptic();

    // Animation d'entrée
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        tension: 90,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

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
  }, [slideAnim, opacityAnim]);

  // ============ CLEANUP ============
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // ============ STYLES SELON TYPE ============
  const getStyle = (type: ToastType) => {
    switch (type) {
      case 'success': return { icon: '✅', color: '#2E7D32', bg: '#E8F5E9', border: '#2E7D32' };
      case 'error': return { icon: '❌', color: '#C62828', bg: '#FFEBEE', border: '#C62828' };
      case 'info': return { icon: 'ℹ️', color: '#1565C0', bg: '#E3F2FD', border: '#1565C0' };
    }
  };

  const style = toast ? getStyle(toast.type) : null;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {/* ====== TOAST ====== */}
      {toast && style && (
        <Animated.View
          style={[
            styles.toastContainer,
            {
              backgroundColor: style.bg,
              borderLeftColor: style.border,
              opacity: opacityAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
          pointerEvents="none"
        >
          <Text style={styles.toastIcon}>{style.icon}</Text>
          <Text style={[styles.toastText, { color: style.color }]} numberOfLines={2}>
            {toast.message}
          </Text>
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
    top: 50, // ✅ En haut de l'écran
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 10,
    borderLeftWidth: 5, // ✅ Bordure colorée à gauche
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 9999,
    minHeight: 48,
  },
  toastIcon: {
    fontSize: 20,
    marginRight: 10,
  },
  toastText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
});