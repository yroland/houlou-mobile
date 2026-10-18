import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, ActivityIndicator, RefreshControl,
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

const CATEGORIES = ['Tous', 'Fruits', 'Légumes', 'Céréales', 'Épicerie', 'Boissons', 'Fraîcheur', 'Plats préparés'];

export default function ProductListScreen({ navigation }: any) {
  const { addToCart, getItemCount } = useCart();
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const { produits, loading, fetchProduits, addToFavorites: addFavSupabase, removeFromFavorites: removeFavSupabase } = useSupabase();

  const [selectedCategorie, setSelectedCategorie] = useState('Tous');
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
    if (selectedCategorie === 'Tous') return produits;
    return produits.filter((p) => p.categorie === selectedCategorie);
  }, [produits, selectedCategorie]);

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
        <Text style={styles.titre}>Tous les produits</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
          <View>
            <Text style={styles.cartIcon}>🛒</Text>
            <AnimatedCartBadge count={getItemCount()} />
          </View>
        </TouchableOpacity>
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
            key={cat}
            style={[styles.filterChip, selectedCategorie === cat && styles.filterChipActive]}
            onPress={() => {
              lightHaptic();
              setSelectedCategorie(cat);
            }}
          >
            <Text style={[styles.filterChipText, selectedCategorie === cat && styles.filterChipTextActive]}>
              {cat}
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

      {/* LISTE */}
      {loading && produits.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      ) : filteredProduits.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🔍</Text>
          <Text style={styles.emptyText}>Aucun produit dans cette catégorie</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.gridContainer}>
            {filteredProduits.map((produit) => (
              <TouchableOpacity
                key={produit.id}
                style={styles.gridCard}
                activeOpacity={0.7}
                onPress={() => {
                  lightHaptic();
                  navigation.navigate('ProductDetail', { product: produit });
                }}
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
                  <Text style={styles.gridImageEmoji}>{produit.image}</Text>
                </View>

                <View style={styles.gridInfo}>
                  <Text style={styles.gridName} numberOfLines={1}>{produit.nom}</Text>
                  <Text style={styles.gridOrigin} numberOfLines={1}>{produit.origine}</Text>
                </View>

                <View style={styles.gridBottomRow}>
                  <Text style={styles.gridPrice}>{produit.prix}</Text>
                  <AnimatedPressable
                    onPress={() => {
                      addToCart(produit);
                      showToast(`${produit.nom} ajouté !`, 'success');
                    }}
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

  filtresScroll: { maxHeight: 50, marginTop: 10 },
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
    width: CARD_WIDTH, backgroundColor: 'white',
    borderRadius: 18, padding: 14, paddingTop: 16,
    marginBottom: 15, alignItems: 'center',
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
    width: 95, height: 95, borderRadius: 48,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 14, marginTop: 4,
  },
  gridImageEmoji: { fontSize: 48 },
  gridInfo: { width: '100%', alignItems: 'center', marginBottom: 14 },
  gridName: { fontSize: 15, fontWeight: '600', color: '#333', textAlign: 'center', marginBottom: 6 },
  gridOrigin: { fontSize: 11, color: '#FF8C42', textAlign: 'center' },
  gridBottomRow: {
    flexDirection: 'row', width: '100%',
    justifyContent: 'space-between', alignItems: 'center', gap: 8,
  },
  gridPrice: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  gridAddBtn: {
    backgroundColor: '#FF8C42',
    width: 38, height: 38, borderRadius: 19,
    justifyContent: 'center', alignItems: 'center',
  },
  gridAddBtnText: { color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: -2 },
});