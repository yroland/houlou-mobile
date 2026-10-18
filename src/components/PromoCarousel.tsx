import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Promotion, isImageUrl, getTypeColor, getTypeLabel } from '../utils/promotionsService';
import { lightHaptic } from '../utils/haptics';

const { width } = Dimensions.get('window');
const CAROUSEL_HEIGHT = 180;
const CARD_WIDTH = width - 30;
const CARD_PADDING = 15;
const SCROLL_INTERVAL = 5000;  // 5 secondes

type Props = {
  promotions: Promotion[];
  onPress: (promo: Promotion) => void;
};

export default function PromoCarousel({ promotions, onPress }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUserInteracting = useRef(false);

  // ============ AUTO-SCROLL ============
  useEffect(() => {
    if (promotions.length <= 1) return;

    autoScrollTimer.current = setInterval(() => {
      if (isUserInteracting.current) return;

      setCurrentIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % promotions.length;
        scrollRef.current?.scrollTo({
          x: nextIndex * (CARD_WIDTH + CARD_PADDING),
          animated: true,
        });
        return nextIndex;
      });
    }, SCROLL_INTERVAL);

    return () => {
      if (autoScrollTimer.current) clearInterval(autoScrollTimer.current);
    };
  }, [promotions.length]);

  const handleScrollBegin = () => {
    isUserInteracting.current = true;
  };

  const handleScrollEnd = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (CARD_WIDTH + CARD_PADDING));
    setCurrentIndex(index);

    setTimeout(() => {
      isUserInteracting.current = false;
    }, 3000);
  };

  // ============ RENDU CARTE ============
  const renderCard = (promo: Promotion) => {
    const gradient = getTypeColor(promo.type);
    const imageUrl = isImageUrl(promo.image);

    return (
      <TouchableOpacity
        key={promo.id}
        activeOpacity={0.9}
        style={styles.cardTouchable}
        onPress={() => {
          lightHaptic();
          onPress(promo);
        }}
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.cardContent}>
            {/* Logo */}
            <View style={styles.logoContainer}>
              {imageUrl ? (
                <Image source={{ uri: promo.image }} style={styles.logoImage} />
              ) : (
                <Text style={styles.logoEmoji}>{promo.image}</Text>
              )}
            </View>

            {/* Infos */}
            <View style={styles.infoContainer}>
              <View style={styles.badgeContainer}>
                <Text style={styles.badgeText}>{getTypeLabel(promo.type)}</Text>
              </View>
              <Text style={styles.titre} numberOfLines={1}>
                {promo.titre}
              </Text>
              <Text style={styles.description} numberOfLines={2}>
                {promo.description}
              </Text>
              {promo.reduction_pourcent && (
                <View style={styles.reductionBadge}>
                  <Text style={styles.reductionText}>
                    -{promo.reduction_pourcent}%
                  </Text>
                </View>
              )}
            </View>

            {/* Flèche */}
            <View style={styles.arrowContainer}>
              <Text style={styles.arrow}>→</Text>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (promotions.length === 0) return null;

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled={false}
        showsHorizontalScrollIndicator={false}
        snapToInterval={CARD_WIDTH + CARD_PADDING}
        decelerationRate="fast"
        contentContainerStyle={styles.scrollContent}
        onScrollBeginDrag={handleScrollBegin}
        onMomentumScrollEnd={handleScrollEnd}
        scrollEventThrottle={16}
      >
        {promotions.map(renderCard)}
      </ScrollView>

      {promotions.length > 1 && (
        <View style={styles.indicators}>
          {promotions.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                index === currentIndex && styles.indicatorActive,
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 15 },
  scrollContent: { paddingHorizontal: 15, paddingVertical: 5 },
  cardTouchable: { marginRight: CARD_PADDING },
  card: {
    width: CARD_WIDTH, height: CAROUSEL_HEIGHT,
    borderRadius: 18, padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 5,
  },
  cardContent: {
    flexDirection: 'row', alignItems: 'center', flex: 1,
  },
  logoContainer: {
    width: 70, height: 70, borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 15,
    borderWidth: 2, borderColor: 'rgba(255, 255, 255, 0.4)',
    overflow: 'hidden',
  },
  logoEmoji: { fontSize: 38 },
  logoImage: { width: '100%', height: '100%' },
  infoContainer: { flex: 1, justifyContent: 'center' },
  badgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10,
    marginBottom: 6,
  },
  badgeText: {
    fontSize: 10, color: 'white', fontWeight: '700',
    letterSpacing: 0.5, textTransform: 'uppercase',
  },
  titre: {
    fontSize: 18, fontWeight: 'bold', color: 'white',
    marginBottom: 4,
  },
  description: {
    fontSize: 12, color: 'rgba(255, 255, 255, 0.95)',
    lineHeight: 16, marginBottom: 6,
  },
  reductionBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  reductionText: {
    fontSize: 14, color: 'white', fontWeight: 'bold',
  },
  arrowContainer: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center', alignItems: 'center',
    marginLeft: 8,
  },
  arrow: { fontSize: 18, color: 'white', fontWeight: 'bold' },
  indicators: {
    flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', marginTop: 10, gap: 6,
  },
  indicator: {
    width: 6, height: 6, borderRadius: 3, backgroundColor: '#CCC',
  },
  indicatorActive: {
    width: 20, backgroundColor: '#FF8C42',
  },
});