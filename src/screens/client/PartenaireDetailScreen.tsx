import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useToast } from '../../components/Toast';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';
import {
  fetchPartenaireById,
  Partenaire,
} from '../../utils/partenairesService';

export default function PartenaireDetailScreen({ navigation, route }: any) {
  const { partenaireId } = route.params;
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [partenaire, setPartenaire] = useState<Partenaire | null>(null);
  const [loading, setLoading] = useState(true);
  const [codeCopied, setCodeCopied] = useState(false);

  // ============ CHARGEMENT ============
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchPartenaireById(partenaireId);
      setPartenaire(data);
      setLoading(false);
    };
    load();
  }, [partenaireId]);

  // ============ CONTACT ============
  const handleCall = () => {
    if (!partenaire) return;
    lightHaptic();
    Linking.openURL(`tel:${partenaire.telephone}`);
  };

  const handleWhatsApp = () => {
    if (!partenaire) return;
    lightHaptic();
    const phone = partenaire.whatsapp.replace(/\+/g, '');
    Linking.openURL(
      `https://wa.me/${phone}?text=Bonjour%20${encodeURIComponent(partenaire.nom)}%20-%20Je%20viens%20de%20HOULOU`
    );
  };

  const handleWebsite = () => {
    if (!partenaire || !partenaire.site_web) return;
    lightHaptic();
    Linking.openURL(partenaire.site_web);
  };

  const handleCopyCode = () => {
    if (!partenaire?.code_promo) return;
    lightHaptic();
    // Note : pour le copier-coller complet, on utilisera Clipboard
    // Pour l'instant, on affiche juste un toast
    setCodeCopied(true);
    showToast(`Code "${partenaire.code_promo}" copié !`, 'success');
    setTimeout(() => setCodeCopied(false), 2000);
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Partenaire</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

  if (!partenaire) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Partenaire introuvable</Text>
          <View style={{ width: 40 }} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => {
          lightHaptic();
          navigation.goBack();
        }}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre} numberOfLines={1}>{partenaire.nom}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ====== HERO ====== */}
        <View style={styles.heroContainer}>
          <View style={styles.heroLogoContainer}>
            <Text style={styles.heroLogo}>{partenaire.logo}</Text>
          </View>

          <Text style={styles.heroTitle}>{partenaire.nom}</Text>

          <View style={styles.categoryBadge}>
            <Text style={styles.categoryText}>🤝 {partenaire.categorie}</Text>
          </View>

          {partenaire.description && (
            <Text style={styles.heroDescription}>{partenaire.description}</Text>
          )}
        </View>

        {/* ====== OFFRE SPÉCIALE ====== */}
        {partenaire.offre && (
          <View style={styles.offerCard}>
            <Text style={styles.offerBadge}>🎁 Offre exclusive HOULOU</Text>
            <Text style={styles.offerText}>{partenaire.offre}</Text>

            {partenaire.code_promo && (
              <>
                <View style={styles.promoContainer}>
                  <Text style={styles.promoLabel}>Code promo</Text>
                  <Text style={styles.promoCode}>{partenaire.code_promo}</Text>
                </View>

                <AnimatedPressable
                  onPress={handleCopyCode}
                  style={[
                    styles.copyBtn,
                    codeCopied && styles.copyBtnActive,
                  ]}
                  scaleTo={0.95}
                >
                  <Text style={styles.copyBtnText}>
                    {codeCopied ? '✅ Copié !' : '📋 Copier le code'}
                  </Text>
                </AnimatedPressable>
              </>
            )}
          </View>
        )}

        {/* ====== CONTACT ====== */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📞 Contacter le partenaire</Text>

          {partenaire.adresse && (
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📍</Text>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Adresse</Text>
                <Text style={styles.infoValue}>{partenaire.adresse}</Text>
              </View>
            </View>
          )}

          {partenaire.telephone && (
            <View style={styles.infoRow}>
              <Text style={styles.infoIcon}>📱</Text>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Téléphone</Text>
                <Text style={styles.infoValue}>{partenaire.telephone}</Text>
              </View>
            </View>
          )}

          {partenaire.site_web && (
            <TouchableOpacity
              style={styles.infoRow}
              onPress={handleWebsite}
            >
              <Text style={styles.infoIcon}>🌐</Text>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Site web</Text>
                <Text style={[styles.infoValue, styles.infoValueLink]}>
                  {partenaire.site_web}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>

        {/* ====== ACTIONS ====== */}
        <View style={styles.actionsContainer}>
          {partenaire.whatsapp && (
            <AnimatedPressable
              onPress={handleWhatsApp}
              style={[styles.actionBtn, styles.actionWhatsApp]}
              scaleTo={0.95}
            >
              <Text style={styles.actionBtnText}>💬 WhatsApp</Text>
            </AnimatedPressable>
          )}

          {partenaire.telephone && (
            <AnimatedPressable
              onPress={handleCall}
              style={[styles.actionBtn, styles.actionCall]}
              scaleTo={0.95}
            >
              <Text style={styles.actionBtnText}>📞 Appeler</Text>
            </AnimatedPressable>
          )}
        </View>

        {/* ====== NOTE ====== */}
        <View style={styles.noteContainer}>
          <Text style={styles.noteText}>
            💡 Mentionnez le code HOULOU pour bénéficier de l'offre exclusive
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },

  // ====== HEADER ======
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 18, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  // ====== HERO ======
  heroContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    marginBottom: 15,
    alignItems: 'center',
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
  },
  heroLogo: { fontSize: 60 },
  heroTitle: {
    fontSize: 24, fontWeight: 'bold', color: '#333',
    marginBottom: 10, textAlign: 'center',
  },
  categoryBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 15,
    marginBottom: 15,
  },
  categoryText: { fontSize: 13, color: '#2E7D32', fontWeight: '600' },
  heroDescription: {
    fontSize: 14, color: '#666', lineHeight: 21,
    textAlign: 'center',
  },

  // ====== OFFRE ======
  offerCard: {
    backgroundColor: '#FFF3E0',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#FF8C42',
  },
  offerBadge: {
    fontSize: 13, fontWeight: 'bold', color: '#E65100',
    marginBottom: 10, textAlign: 'center',
  },
  offerText: {
    fontSize: 17, fontWeight: 'bold', color: '#333',
    textAlign: 'center', marginBottom: 15, lineHeight: 24,
  },
  promoContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    alignItems: 'center',
    borderStyle: 'dashed',
    borderWidth: 2,
    borderColor: '#FF8C42',
  },
  promoLabel: { fontSize: 11, color: '#999', marginBottom: 5, fontWeight: '600' },
  promoCode: {
    fontSize: 22, fontWeight: 'bold', color: '#FF8C42',
    letterSpacing: 2,
  },
  copyBtn: {
    backgroundColor: '#2E7D32',
    padding: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  copyBtnActive: { backgroundColor: '#4CAF50' },
  copyBtnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  // ====== SECTION ======
  section: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#333',
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  infoIcon: { fontSize: 20, marginRight: 12, marginTop: 2 },
  infoContent: { flex: 1 },
  infoLabel: { fontSize: 11, color: '#999', marginBottom: 3 },
  infoValue: { fontSize: 14, color: '#333', fontWeight: '500' },
  infoValueLink: { color: '#2196F3', textDecorationLine: 'underline' },

  // ====== ACTIONS ======
  actionsContainer: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 15,
  },
  actionBtn: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  actionWhatsApp: { backgroundColor: '#25D366' },
  actionCall: { backgroundColor: '#FF8C42' },
  actionBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },

  // ====== NOTE ======
  noteContainer: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#2E7D32',
  },
  noteText: {
    fontSize: 12, color: '#2E7D32',
    lineHeight: 18, textAlign: 'center',
  },
});