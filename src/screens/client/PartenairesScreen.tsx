import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { lightHaptic } from '../../utils/haptics';

// Détection image URL vs emoji
const isImageUrl = (str: string) =>
  str?.startsWith('http://') || str?.startsWith('https://');

export default function PartenairesScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [partenaires, setPartenaires] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ============ CHARGEMENT ============
  const loadPartenaires = async () => {
    try {
      console.log('🤝 Chargement des partenaires...');
      const data = await supabaseFetch(
        `partenaires?select=*&order=ordre.asc`
      );
      setPartenaires(data || []);
      console.log('✅ Partenaires chargés:', data?.length || 0);
    } catch (err: any) {
      console.error('❌ Erreur partenaires:', err.message);
      setPartenaires([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPartenaires();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadPartenaires();
    setRefreshing(false);
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Nos partenaires</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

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
        <Text style={styles.titre}>Nos partenaires</Text>
        <View style={styles.badgeHeader}>
          <Text style={styles.badgeHeaderText}>{partenaires.length}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* INTRO */}
        <View style={styles.introCard}>
          <Text style={styles.introEmoji}>🤝</Text>
          <Text style={styles.introTitle}>Nos partenaires de confiance</Text>
          <Text style={styles.introText}>
            Découvrez les commerces et services qui accompagnent HOULOU
            au quotidien. Mentionnez le code HOULOU pour bénéficier
            des offres exclusives !
          </Text>
        </View>

        {/* LISTE */}
        {partenaires.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🤝</Text>
            <Text style={styles.emptyText}>
              Aucun partenaire pour le moment
            </Text>
          </View>
        ) : (
          partenaires.map((partenaire) => {
            const isUrl = isImageUrl(partenaire.logo);
            return (
              <TouchableOpacity
                key={partenaire.id}
                style={styles.partenaireCard}
                activeOpacity={0.7}
                onPress={() => {
                  lightHaptic();
                  navigation.navigate('PartenaireDetail', {
                    partenaireId: partenaire.id,
                  });
                }}
              >
                {/* LOGO */}
                <View style={styles.logoContainer}>
                  {isUrl ? (
                    <Image
                      source={{ uri: partenaire.logo }}
                      style={styles.logoImage}
                    />
                  ) : (
                    <Text style={styles.logoEmoji}>
                      {partenaire.logo || '🤝'}
                    </Text>
                  )}
                </View>

                {/* INFO */}
                <View style={styles.infoContainer}>
                  <Text style={styles.nom} numberOfLines={1}>
                    {partenaire.nom}
                  </Text>

                  {partenaire.categorie && (
                    <View style={styles.categorieBadge}>
                      <Text style={styles.categorieText}>
                        {partenaire.categorie}
                      </Text>
                    </View>
                  )}

                  {partenaire.description && (
                    <Text style={styles.description} numberOfLines={2}>
                      {partenaire.description}
                    </Text>
                  )}

                  {partenaire.offre && (
                    <Text style={styles.offre} numberOfLines={1}>
                      🎁 {partenaire.offre}
                    </Text>
                  )}
                </View>

                {/* ARROW */}
                <Text style={styles.arrow}>→</Text>
              </TouchableOpacity>
            );
          })
        )}

        {/* NOTE */}
        <View style={styles.noteCard}>
          <Text style={styles.noteText}>
            💡 Vous êtes un commerce et souhaitez devenir partenaire HOULOU ?
            Contactez-nous à contact@houlou.ci
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },

  // HEADER
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: {
    fontSize: 18, fontWeight: 'bold', color: 'white',
    flex: 1, textAlign: 'center',
  },
  badgeHeader: {
    backgroundColor: '#FF8C42', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    minWidth: 40, alignItems: 'center',
  },
  badgeHeaderText: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  scrollContent: { padding: 15 },

  // INTRO
  introCard: {
    backgroundColor: '#E8F5E9',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#2E7D32',
  },
  introEmoji: { fontSize: 40, marginBottom: 10 },
  introTitle: {
    fontSize: 17, fontWeight: 'bold', color: '#2E7D32',
    marginBottom: 8, textAlign: 'center',
  },
  introText: {
    fontSize: 13, color: '#333',
    textAlign: 'center', lineHeight: 19,
  },

  // CARTE PARTENAIRE
  partenaireCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  logoContainer: {
    width: 65, height: 65, borderRadius: 33,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 15,
    borderWidth: 2, borderColor: '#FF8C42',
    overflow: 'hidden',
  },
  logoEmoji: { fontSize: 32 },
  logoImage: { width: '100%', height: '100%' },

  infoContainer: { flex: 1 },
  nom: {
    fontSize: 16, fontWeight: 'bold', color: '#333',
    marginBottom: 4,
  },
  categorieBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8, paddingVertical: 2,
    borderRadius: 8, marginBottom: 5,
  },
  categorieText: { fontSize: 10, color: '#2E7D32', fontWeight: '600' },
  description: {
    fontSize: 12, color: '#666',
    lineHeight: 16, marginBottom: 4,
  },
  offre: {
    fontSize: 11, color: '#E65100',
    fontWeight: '600',
  },
  arrow: {
    fontSize: 22, color: '#FF8C42',
    fontWeight: 'bold', marginLeft: 8,
  },

  // EMPTY
  emptyContainer: {
    alignItems: 'center', padding: 40, marginTop: 20,
  },
  emptyEmoji: { fontSize: 60, marginBottom: 15 },
  emptyText: { fontSize: 15, color: '#999', textAlign: 'center' },

  // NOTE
  noteCard: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 12,
    marginTop: 10,
    borderLeftWidth: 3, borderLeftColor: '#FF8C42',
  },
  noteText: {
    fontSize: 12, color: '#E65100',
    lineHeight: 18, textAlign: 'center',
  },
});