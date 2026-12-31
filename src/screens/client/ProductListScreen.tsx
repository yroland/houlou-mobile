import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Dimensions, ActivityIndicator, RefreshControl, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoriteContext';
import { useSupabase } from '../../context/SupabaseContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import AnimatedCartBadge from '../../components/AnimatedCartBadge';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 45) / 2;

const SOUS_CATEGORIES: Record<string, string[]> = {
  'tous': [],
  'fruits': ['fruits'],
  'legumes': ['legumes', 'feuilles', 'tubercules'],
  'cereales': ['cereales', 'legumineuses'],
  'epicerie': ['epicerie', 'condiments'],
  'boissons': ['boissons'],
  'fraicheur': ['fraicheur', 'poissons-frais', 'poissons-seches', 'viandes', 'produits-laitiers'],
  'plats-prepares': ['plats-prepares', 'produits-transformes'],
};

const CATEGORIES = [
  { label: 'Tous', slug: 'tous' },
  { label: 'Fruits', slug: 'fruits' },
  { label: 'Légumes', slug: 'legumes' },
  { label: 'Céréales', slug: 'cereales' },
  { label: 'Épicerie', slug: 'epicerie' },
  { label: 'Boissons', slug: 'boissons' },
  { label: 'Fraîcheur', slug: 'fraicheur' },
  { label: 'Plats préparés', slug: 'plats-prepares' },
];

const normalizeCategory = (cat: string) => {
  return cat.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
};

const removeAccents = (str: string | undefined | null) => {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
};

export default function ProductListScreen({ navigation }: any) {
  const { addToCart, getItemCount } = useCart();
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const {
    produits, loading, fetchProduits,
    addToFavorites: addFavSupabase,
    removeFromFavorites: removeFavSupabase
  } = useSupabase();

  const [selectedSlug, setSelectedSlug] = useState('tous');
  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  useEffect(() => {
    if (produits.length === 0) fetchProduits();
  }, [fetchProduits, produits.length]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchProduits();
    setRefreshing(false);
  };

  const filteredProduits = useMemo(() => {
    let list = produits || [];

    if (selectedSlug !== 'tous') {
      const slugs = SOUS_CATEGORIES[selectedSlug] || [selectedSlug];
      list = list.filter((p) => slugs.includes(normalizeCategory(p.categorie || '')));
    }

    if (searchText.trim() !== '') {
      list = list.filter((p) => removeAccents(p.nom).includes(removeAccents(searchText)));
    }

    return list;
  }, [produits, selectedSlug, searchText]);

  const handleToggleFavorite = async (produit: any) => {
    const isFav = isFavorite(produit.id);
    if (isFav) {
      removeFromFavorites(produit.id);
      showToast(`${produit.nom} retiré des favoris`, 'info');
    } else {
      addToFavorites(produit);
      showToast(`${produit.nom} ajouté aux favoris !`, 'success');
    }
    try {
      if (isFav) await removeFavSupabase(userId, produit.id);
      else await addFavSupabase(userId, produit.id);
    } catch (err: any) {
      if (err.message?.includes('409')) return;
      if (isFav) addToFavorites(produit);
      else removeFromFavorites(produit.id);
    }
  };

  const handleAddToCart = (produit: any) => {
    addToCart(produit);
    showToast(`${produit.nom} ajouté !`, 'success');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => { lightHaptic(); navigation.goBack(); }}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Tous les produits</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
          <View>
            <Text style={styles.cartIcon}>🛒</Text>
            <AnimatedCartBadge count={getItemCount()} />
          </View>
        </TouchableOpacity>
      </View>

      {/* BARRE DE RECHERCHE FIXE */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un produit..."
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={setSearchText}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* FILTRES CATÉGORIES */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtresScroll}
        contentContainerStyle={styles.filtresContent}
      >
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat.slug}
            style={[styles.filterChip, selectedSlug === cat.slug && styles.filterChipActive]}
            onPress={() => { lightHaptic(); setSelectedSlug(cat.slug); }}
          >
            <Text style={[styles.filterChipText, selectedSlug === cat.slug && styles.filterChipTextActive]}>
              {cat.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* COMPTEUR */}
      <View style={styles.compteurContainer}>
        <Text style={styles.compteurText}>
          📊 {filteredProduits.length} produit{filteredProduits.length > 1 ? 's' : ''}
        </Text>
      </View>

      {/* LISTE EN GRILLE */}
      {loading && produits.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      ) : filteredProduits.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyText}>
            {searchText !== '' ? 'Aucun produit trouvé' : 'Aucun produit dans cette catégorie'}
          </Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.gridContainer}>
            {filteredProduits.map((produit) => (
              <TouchableOpacity
                key={produit.id}
                style={styles.gridCard}
                activeOpacity={0.7}
                onPress={() => { lightHaptic(); navigation.navigate('ProductDetail', { product: produit }); }}
              >
                <View style={styles.gridFavBtnTop}>
                  <AnimatedPressable
                    onPress={() => handleToggleFavorite(produit)}
                    style={styles.gridFavBtnInner}
                    scaleTo={0.8}
                  >
                    <Text style={styles.gridFavBtnTopText}>
                      {isFavorite(produit.id) ? '❤️' : '🤍'}
                    </Text>
                  </AnimatedPressable>
                </View>

                <View style={styles.gridImageContainer}>
                  {produit.image?.startsWith('http') ? (
                    <Image
                      source={{ uri: produit.image }}
                      style={{ width: '100%', height: '100%', borderRadius: 45 }}
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={styles.gridImageEmoji}>{produit.image || '📦'}</Text>
                  )}
                </View>

                <View style={styles.gridInfo}>
                  <Text style={styles.gridName} numberOfLines={1}>{produit.nom}</Text>
                </View>

                <View style={styles.gridBottomRow}>
                  <Text style={styles.gridPrice} numberOfLines={2}>{produit.prix}</Text>
                  <AnimatedPressable
                    onPress={() => handleAddToCart(produit)}
                    style={styles.gridAddBtn}
                  >
                    <Text style={styles.gridAddBtnText}>+</Text>
                  </AnimatedPressable>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>
      )}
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
  cartIcon: { fontSize: 26, color: 'white' },

  // Barre de recherche
  searchContainer: {
    paddingHorizontal: 15, paddingTop: 12, paddingBottom: 6,
    backgroundColor: '#F9F6F0',
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'white', borderRadius: 25,
    paddingHorizontal: 15, paddingVertical: 4,
    borderWidth: 1, borderColor: '#E0E0E0',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 2, elevation: 1,
  },
  searchIcon: { fontSize: 16, marginRight: 8, color: '#666' },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, color: '#333' },
  clearIcon: { fontSize: 16, color: '#999', padding: 5 },

  filtresScroll: { maxHeight: 50 },
  filtresContent: { paddingHorizontal: 15, gap: 8, paddingVertical: 8 },
  filterChip: {
    backgroundColor: 'white', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8,
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  filterChipActive: { backgroundColor: '#2E7D32', borderColor: '#2E7D32' },
  filterChipText: { fontSize: 13, color: '#666', fontWeight: '600' },
  filterChipTextActive: { color: 'white' },

  compteurContainer: { paddingHorizontal: 15, paddingBottom: 8 },
  compteurText: { fontSize: 13, color: '#666', fontWeight: '500' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 60, marginBottom: 15 },
  emptyText: { fontSize: 16, color: '#999', textAlign: 'center' },

  scrollContent: { flex: 1 },
  gridContainer: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 15, justifyContent: 'space-between',
  },
  gridCard: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 12,
    paddingTop: 16,
    marginBottom: 15,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 5, elevation: 3,
  },
  gridFavBtnTop: { position: 'absolute', top: 8, right: 8, zIndex: 10 },
  gridFavBtnInner: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: '#FF8C42',
  },
  gridFavBtnTopText: { fontSize: 15 },
  gridImageContainer: {
    width: 90, height: 90, borderRadius: 45,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 10, marginTop: 4,
  },
  gridImageEmoji: { fontSize: 46 },
  gridInfo: { width: '100%', alignItems: 'center', marginBottom: 8, paddingHorizontal: 4 },
  gridName: { fontSize: 14, fontWeight: '600', color: '#333', textAlign: 'center' },

  gridBottomRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  gridPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2E7D32',
    flex: 1,
    flexWrap: 'wrap',
  },
  gridAddBtn: {
    backgroundColor: '#FF8C42',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 3, elevation: 3,
  },
  gridAddBtnText: { color: 'white', fontSize: 20, fontWeight: 'bold', marginTop: -2 },
});