import React, { useEffect, useRef } from 'react';
import { 
  View, StyleSheet, Animated, ViewStyle, StyleProp, Dimensions 
} from 'react-native';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 45) / 2;

// ============ BLOC SKELETON ============
type SkeletonBlockProps = {
  width?: number | `${number}%`;   // ✅ Type précis
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;    // ✅ StyleProp au lieu de ViewStyle
};

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  width = '100%',
  height,
  borderRadius = 8,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: '#E0E0E0',
          opacity,
        },
        style,
      ] as StyleProp<ViewStyle>}   // ✅ Cast au type correct
    />
  );
};

// ============ SKELETON CARTE PRODUIT ============
export const ProductCardSkeleton = () => {
  return (
    <View style={styles.cardSkeleton}>
      <SkeletonBlock width={95} height={95} borderRadius={48} />
      <SkeletonBlock width="70%" height={14} style={{ marginTop: 14 }} />
      <SkeletonBlock width="50%" height={10} style={{ marginTop: 8 }} />
      <View style={styles.bottomRow}>
        <SkeletonBlock width={60} height={16} />
        <SkeletonBlock width={38} height={38} borderRadius={19} />
      </View>
    </View>
  );
};

// ============ SKELETON GRILLE PRODUITS ============
export const ProductGridSkeleton = ({ count = 4 }: { count?: number }) => {
  return (
    <View style={styles.gridSkeleton}>
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </View>
  );
};

// ============ SKELETON CATÉGORIES ============
export const CategoriesSkeleton = ({ count = 6 }: { count?: number }) => {
  return (
    <View style={styles.categoriesSkeleton}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.categoryItemSkeleton}>
          <SkeletonBlock width={60} height={60} borderRadius={30} />
          <SkeletonBlock width={50} height={10} style={{ marginTop: 8 }} />
        </View>
      ))}
    </View>
  );
};

// ============ SKELETON LISTE COMMANDES ============
export const CommandesListSkeleton = ({ count = 3 }: { count?: number }) => {
  return (
    <View style={{ padding: 15 }}>
      {Array.from({ length: count }).map((_, index) => (
        <View key={index} style={styles.commandeSkeleton}>
          <View style={styles.commandeHeaderSkeleton}>
            <SkeletonBlock width="50%" height={16} />
            <SkeletonBlock width={80} height={24} borderRadius={12} />
          </View>
          <SkeletonBlock width="90%" height={12} style={{ marginTop: 12 }} />
          <SkeletonBlock width="60%" height={12} style={{ marginTop: 8 }} />
          <View style={styles.commandeFooterSkeleton}>
            <SkeletonBlock width="30%" height={14} />
            <SkeletonBlock width="30%" height={18} />
          </View>
        </View>
      ))}
    </View>
  );
};

// ============ SKELETON DÉTAIL PRODUIT ============
export const ProductDetailSkeleton = () => {
  return (
    <View style={{ padding: 20 }}>
      <SkeletonBlock width="100%" height={240} borderRadius={20} />
      <SkeletonBlock width="70%" height={28} style={{ marginTop: 24 }} />
      <SkeletonBlock width="40%" height={24} style={{ marginTop: 12 }} />
      <SkeletonBlock width="100%" height={14} style={{ marginTop: 24 }} />
      <SkeletonBlock width="100%" height={14} style={{ marginTop: 8 }} />
      <SkeletonBlock width="80%" height={14} style={{ marginTop: 8 }} />
      <View style={styles.infoRowSkeleton}>
        <SkeletonBlock width="30%" height={80} borderRadius={12} />
        <SkeletonBlock width="30%" height={80} borderRadius={12} />
        <SkeletonBlock width="30%" height={80} borderRadius={12} />
      </View>
    </View>
  );
};

// ============ STYLES ============
const styles = StyleSheet.create({
  cardSkeleton: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 14,
    paddingTop: 16,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  gridSkeleton: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    justifyContent: 'space-between',
  },
  categoriesSkeleton: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    marginTop: 10,
    marginBottom: 10,
  },
  categoryItemSkeleton: {
    alignItems: 'center',
    marginRight: 15,
  },
  commandeSkeleton: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  commandeHeaderSkeleton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  commandeFooterSkeleton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  infoRowSkeleton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
});