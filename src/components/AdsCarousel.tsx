import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, Image, NativeScrollEvent, NativeSyntheticEvent,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Partenaire } from '../utils/partenairesService';
import { lightHaptic } from '../utils/haptics';

const { width } = Dimensions.get('window');
const CAROUSEL_HEIGHT = 180;
const CARD_WIDTH = width - 30;
const CARD_PADDING = 15;
const SCROLL_INTERVAL = 5000;   // ✅ 5 secondes (standard Uber Eats)

// ============ COULEURS DE DÉGRADÉ PAR CATÉGORIE ============
const GRADIENTS: { [key: string]: [string, string] } = {
  'Restaurant':   ['#FF8C42', '#E65100'],
  'Banque':       ['#2196F3', '#0D47A1'],
  'Supermarché':  ['#4CAF50', '#1B5E20'],
  'Mode':         ['#9C27B0', '#4A148C'],
  'Automobile':   ['#607D8B', '#263238'],
  'Partenaire':   ['#FF8C42', '#E65100'],
};

type Props = {
  partenaires: Partenaire[];
  onPress: (partenaire: Partenaire) => void;
};

export default function AdsCarousel({ partenaires, onPress }: Props) {
  const scrollRef = useRef<ScrollView>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const autoScrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const isUserInteracting = useRef(false);

  // ============ AUTO-SCROLL ============
  useEffect(() => {
    if (partenaires.length <= 1) return;

    const startAutoScroll = () => {
      autoScrollTimer.current = setInterval(() => {
        if (isUserInteracting.current) return;

        setCurrentIndex((prevIndex) => {
          const nextIndex = (prevIndex + 1) % partenaires.length;
          scrollRef.current?.scrollTo({
            x: nextIndex * (CARD_WIDTH + CARD_PADDING),
            animated: true,
          });
          return nextIndex;
        });
      }, SCROLL_INTERVAL);
    };

    startAutoScroll();

    return () => {
      if (autoScrollTimer.current) {
        clearInterval(autoScrollTimer.current);
      }
    };
  }, [partenaires.length]);

  // ============ DÉTECTION DU SCROLL MANUEL ============
  const handleScrollBegin = () => {
    isUserInteracting.current = true;
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (CARD_WIDTH + CARD_PADDING));
    setCurrentIndex(index);

    // Reprend l'auto-scroll 3s après interaction manuelle
    setTimeout(() => {
      isUserInteracting.current = false;
    }, 3000);
  };

  // ============ DÉTECTION IMAGE VS EMOJI ============
  const isImageUrl = (logo: string) => {
    return logo?.startsWith('http://') || logo?.startsWith('https://');
  };

  // ============ RENDU D'UNE CARTE ============
  const renderCard = (partenaire: Partenaire) => {
    const gradient = GRADIENTS[partenaire.categorie] || GRADIENTS['Partenaire'];
    const imageUrl = isImageUrl(partenaire.logo);

    return (
      <TouchableOpacity
        key={partenaire.id}
        activeOpacity={0.9}
        style={styles.cardTouchable}
        onPress={() => {
          lightHaptic();
          onPress(partenaire);
        }}
      >
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.card}
        >
          <View style={styles.cardContent}>
            {/* Logo : Image ou Emoji */}
            <View style={styles.logoContainer}>
              {imageUrl ? (
                <Image
                  source={{ uri: partenaire.logo }}
                  style={styles.logoImage}
                  resizeMode="cover"
                />
              ) : (
                <Text style={styles.logoEmoji}>{partenaire.logo}</Text>
              )}
            </View>

            {/* Infos */}
            <View style={styles.infoContainer}>
              <View style={styles.badgeContainer}>
                <Text style={styles.badgeText}>{partenaire.categorie}</Text>
              </View>
              <Text style={styles.nom} numberOfLines={1}>
                {partenaire.nom}
              </Text>
              <Text style={styles.offre} numberOfLines={2}>
                {partenaire.offre}
              </Text>
              {partenaire.code_promo && (
                <View style={styles.codeContainer}>
                  <Text style={styles.codeText}>
                    Code : {partenaire.code_promo}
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

  if (partenaires.length === 0) return null;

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
        {partenaires.map(renderCard)}
      </ScrollView>

      {/* Indicateurs de position */}
      {partenaires.length > 1 && (
        <View style={styles.indicators}>
          {partenaires.map((_, index) => (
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
  container: {
    marginBottom: 15,
  },
  scrollContent: {
    paddingHorizontal: 15,
    paddingVertical: 5,
  },
  cardTouchable: {
    marginRight: CARD_PADDING,
  },
  card: {
    width: CARD_WIDTH,
    height: CAROUSEL_HEIGHT,
    borderRadius: 18,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    overflow: 'hidden',
  },
  logoEmoji: { fontSize: 38 },
  logoImage: { width: '100%', height: '100%' },
  infoContainer: { flex: 1, justifyContent: 'center' },
  badgeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 6,
  },
  badgeText: {
    fontSize: 10,
    color: 'white',
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  nom: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  offre: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.95)',
    lineHeight: 18,
    marginBottom: 6,
  },
  codeContainer: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    borderStyle: 'dashed',
  },
  codeText: {
    fontSize: 10,
    color: 'white',
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  arrowContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  arrow: {
    fontSize: 18,
    color: 'white',
    fontWeight: 'bold',
  },
  indicators: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  indicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CCC',
  },
  indicatorActive: {
    width: 20,
    backgroundColor: '#FF8C42',
  },
});