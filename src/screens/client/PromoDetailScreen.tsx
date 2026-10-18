import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useToast } from '../../components/Toast';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';
import {
  fetchPromotionById, Promotion, isImageUrl, getTypeLabel, getTypeColor,
} from '../../utils/promotionsService';
import { supabaseFetch } from '../../context/SupabaseContext';

export default function PromoDetailScreen({ navigation, route }: any) {
  const { promotionId } = route.params;
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [promo, setPromo] = useState<Promotion | null>(null);
  const [produits, setProduits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [codeCopied, setCodeCopied] = useState(false);

  // ============ CHARGEMENT ============
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchPromotionById(promotionId);
      setPromo(data);

      // Charger les produits concernés
      if (data?.categories && data.categories.length > 0) {
        try {
          const categoriesFilter = data.categories.map((c) => `"${c}"`).join(',');
          const produitsData = await supabaseFetch(
            `produits?select=id,nom,prix,image,origine,categorie&categorie=in.(${categoriesFilter})&limit=20`
          );
          setProduits(produitsData || []);
        } catch (err: any) {
          console.error('❌ Erreur produits promo:', err.message);
        }
      }

      setLoading(false);
    };
    load();
  }, [promotionId]);

  // ============ ACTIONS ============
  const handleCopyCode = () => {
    if (!promo?.code_promo) return;
    lightHaptic();
    setCodeCopied(true);
    showToast(`Code "${promo.code_promo}" copié !`, 'success');
    setTimeout(() => setCodeCopied(false), 2000);
  };

  const handleOpenLink = () => {
    if (!promo?.lien_externe) return;
    lightHaptic();
    Linking.openURL(promo.lien_externe);
  };

  const handleViewProduct = (produit: any) => {
    lightHaptic();
    navigation.navigate('ProductDetail', { product: produit });
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Promotion</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

  if (!promo) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Promo introuvable</Text>
          <View style={{ width: 40 }} />
        </View>
      </View>
    );
  }

  const imageUrl = isImageUrl(promo.image);

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => {
          lightHaptic();
          navigation.goBack();
        }}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Détail promotion</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO */}
        <View style={styles.heroContainer}>
          <View style={styles.heroLogoContainer}>
            {imageUrl ? (
              <Image source={{ uri: promo.image }} style={styles.heroImage} />
            ) : (
              <Text style={styles.heroEmoji}>{promo.image}</Text>
            )}
          </View>

          <View style={styles.typeBadge}>
            <Text style={styles.typeBadgeText}>{getTypeLabel(promo.type)}</Text>
          </View>

          <Text style={styles.heroTitle}>{promo.titre}</Text>

          {promo.reduction_pourcent && (
            <View style={styles.reductionContainer}>
              <Text style={styles.reductionText}>
                -{promo.reduction_pourcent}% de réduction
              </Text>
            </View>
          )}

          {promo.description && (
            <Text style={styles.heroDescription}>{promo.description}</Text>
          )}

          {promo.date_fin && (
            <Text style={styles.dateFin}>
              ⏰ Valable jusqu'au {new Date(promo.date_fin).toLocaleDateString('fr-FR')}
            </Text>
          )}
        </View>

        {/* CODE PROMO */}
        {promo.code_promo && (
          <View style={styles.codeCard}>
            <Text style={styles.codeLabel}>🎁 Code promotionnel</Text>
            <View style={styles.codeBox}>
              <Text style={styles.codeValue}>{promo.code_promo}</Text>
            </View>
            <AnimatedPressable
              onPress={handleCopyCode}
              style={[styles.copyBtn, codeCopied && styles.copyBtnActive]}
              scaleTo={0.95}
            >
              <Text style={styles.copyBtnText}>
                {codeCopied ? '✅ Copié !' : '📋 Copier le code'}
              </Text>
            </AnimatedPressable>
          </View>
        )}

        {/* PRODUITS CONCERNÉS */}
        {produits.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              🛒 Produits concernés ({produits.length})
            </Text>

            {produits.map((produit) => (
              <TouchableOpacity
                key={produit.id}
                style={styles.produitRow}
                onPress={() => handleViewProduct(produit)}
              >
                <View style={styles.produitImage}>
                  <Text style={styles.produitEmoji}>{produit.image}</Text>
                </View>
                <View style={styles.produitInfo}>
                  <Text style={styles.produitNom} numberOfLines={1}>
                    {produit.nom}
                  </Text>
                  <Text style={styles.produitOrigine} numberOfLines={1}>
                    {produit.origine}
                  </Text>
                  <Text style={styles.produitPrix}>{produit.prix}</Text>
                </View>
                <Text style={styles.produitArrow}>→</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* LIEN EXTERNE */}
        {promo.lien_externe && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>🔗 En savoir plus</Text>
            <AnimatedPressable
              onPress={handleOpenLink}
              style={styles.linkBtn}
              scaleTo={0.95}
            >
              <Text style={styles.linkBtnText}>Visiter le site</Text>
            </AnimatedPressable>
          </View>
        )}

        {/* NOTE */}
        <View style={styles.noteContainer}>
          <Text style={styles.noteText}>
            💡 Mentionnez le code HOULOU pour bénéficier de l'offre
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 18, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scrollView: { flex: 1, padding: 15 },

  // HERO
  heroContainer: {
    backgroundColor: 'white', borderRadius: 20, padding: 25,
    marginBottom: 15, alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 5, elevation: 3,
  },
  heroLogoContainer: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 15,
    borderWidth: 3, borderColor: '#FF8C42',
    overflow: 'hidden',
  },
  heroEmoji: { fontSize: 60 },
  heroImage: { width: '100%', height: '100%' },
  typeBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 14,
    paddingVertical: 6, borderRadius: 15, marginBottom: 10,
  },
  typeBadgeText: { fontSize: 12, color: '#2E7D32', fontWeight: 'bold' },
  heroTitle: {
    fontSize: 24, fontWeight: 'bold', color: '#333',
    marginBottom: 10, textAlign: 'center',
  },
  reductionContainer: {
    backgroundColor: '#FF8C42', paddingHorizontal: 16,
    paddingVertical: 8, borderRadius: 15, marginBottom: 12,
  },
  reductionText: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  heroDescription: {
    fontSize: 14, color: '#666', textAlign: 'center',
    lineHeight: 20, marginBottom: 10,
  },
  dateFin: {
    fontSize: 12, color: '#999', fontStyle: 'italic', marginTop: 5,
  },

  // CODE
  codeCard: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 20,
    marginBottom: 15, borderWidth: 2, borderColor: '#FF8C42',
  },
  codeLabel: {
    fontSize: 13, fontWeight: 'bold', color: '#E65100',
    textAlign: 'center', marginBottom: 10,
  },
  codeBox: {
    backgroundColor: 'white', borderRadius: 12, padding: 15,
    marginBottom: 12, alignItems: 'center',
    borderStyle: 'dashed', borderWidth: 2, borderColor: '#FF8C42',
  },
  codeValue: {
    fontSize: 22, fontWeight: 'bold', color: '#FF8C42',
    letterSpacing: 2,
  },
  copyBtn: {
    backgroundColor: '#2E7D32', padding: 12,
    borderRadius: 10, alignItems: 'center',
  },
  copyBtnActive: { backgroundColor: '#4CAF50' },
  copyBtnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  // SECTION
  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12,
  },

  // PRODUIT
  produitRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  produitImage: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  produitEmoji: { fontSize: 24 },
  produitInfo: { flex: 1 },
  produitNom: { fontSize: 14, fontWeight: '600', color: '#333' },
  produitOrigine: { fontSize: 11, color: '#FF8C42', marginTop: 2 },
  produitPrix: { fontSize: 13, fontWeight: 'bold', color: '#2E7D32', marginTop: 3 },
  produitArrow: { fontSize: 18, color: '#FF8C42' },

  // LINK
  linkBtn: {
    backgroundColor: '#2196F3', padding: 14,
    borderRadius: 10, alignItems: 'center',
  },
  linkBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },

  // NOTE
  noteContainer: {
    backgroundColor: '#E8F5E9', borderRadius: 12, padding: 12,
    borderLeftWidth: 3, borderLeftColor: '#2E7D32',
  },
  noteText: {
    fontSize: 12, color: '#2E7D32',
    textAlign: 'center', lineHeight: 18,
  },
});