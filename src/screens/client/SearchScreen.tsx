import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, 
  TouchableOpacity, Modal, Dimensions, Image, ActivityIndicator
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

// ============ TRANCHES DE PRIX ============
const PRIX_RANGES = [
  { id: 'all', label: 'Tous les prix', min: 0, max: Infinity },
  { id: 'low', label: 'Moins de 500 FCFA', min: 0, max: 500 },
  { id: 'mid', label: '500 - 1000 FCFA', min: 500, max: 1000 },
  { id: 'high', label: '1000 - 2000 FCFA', min: 1000, max: 2000 },
  { id: 'premium', label: 'Plus de 2000 FCFA', min: 2000, max: Infinity },
];

// ============ CATÉGORIES ============
const CATEGORIES = [
  'Fruits', 'Légumes', 'Céréales', 'Épicerie', 
  'Boissons', 'Fraîcheur', 'Plats préparés',
];

// ============ TYPES DE TRI ============
const TRIS = [
  { id: 'default', label: 'Par défaut', icon: '📋' },
  { id: 'price_asc', label: 'Prix croissant', icon: '⬆️' },
  { id: 'price_desc', label: 'Prix décroissant', icon: '⬇️' },
  { id: 'name_asc', label: 'Nom (A-Z)', icon: '🔤' },
];

const removeAccents = (str: string | undefined | null) => {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
};

const parsePrice = (price: string | number) => {
  if (typeof price === 'number') return price;
  return parseInt(price.replace(/[^0-9]/g, ''), 10) || 0;
};

export default function SearchScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { addToCart, getItemCount } = useCart();
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const { 
    produits, loading, fetchProduits,
    addToFavorites: addFavSupabase,
    removeFromFavorites: removeFavSupabase,
  } = useSupabase();

  // ============ STATES ============
  const [searchText, setSearchText] = useState('');
  const [selectedPrix, setSelectedPrix] = useState('all');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTri, setSelectedTri] = useState('default');

  // Modals
  const [prixModalVisible, setPrixModalVisible] = useState(false);
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [triModalVisible, setTriModalVisible] = useState(false);

  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  // ============ CHARGEMENT ============
  useEffect(() => {
    if (produits.length === 0) fetchProduits();
  }, [fetchProduits, produits.length]);

  // ============ FILTRAGE + TRI ============
  const filteredAndSorted = useMemo(() => {
    let result = [...(produits || [])];

    // 1. Filtre recherche texte
    if (searchText.trim()) {
      result = result.filter((p) =>
        removeAccents(p.nom).includes(removeAccents(searchText))
      );
    }

    // 2. Filtre prix
    const prixRange = PRIX_RANGES.find((r) => r.id === selectedPrix);
    if (prixRange && prixRange.id !== 'all') {
      result = result.filter((p) => {
        const price = parsePrice(p.prix);
        return price >= prixRange.min && price < prixRange.max;
      });
    }

    // 3. Filtre catégories (multi-sélection)
    if (selectedCategories.length > 0) {
      result = result.filter((p) =>
        p.categorie && selectedCategories.includes(p.categorie)
      );
    }

    // 4. Tri
    switch (selectedTri) {
      case 'price_asc':
        result.sort((a, b) => parsePrice(a.prix) - parsePrice(b.prix));
        break;
      case 'price_desc':
        result.sort((a, b) => parsePrice(b.prix) - parsePrice(a.prix));
        break;
      case 'name_asc':
        result.sort((a, b) => a.nom.localeCompare(b.nom));
        break;
      default:
        // Par défaut : ordre d'origine
        break;
    }

    return result;
  }, [produits, searchText, selectedPrix, selectedCategories, selectedTri]);

  // ============ COMPTEUR FILTRES ACTIFS ============
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedPrix !== 'all') count++;
    count += selectedCategories.length;
    if (selectedTri !== 'default') count++;
    return count;
  }, [selectedPrix, selectedCategories, selectedTri]);

  // ============ ACTIONS ============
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
      if (err.message?.includes('409') || err.message?.includes('duplicate key')) return;
      if (isFav) addToFavorites(produit);
      else removeFromFavorites(produit.id);
    }
  };

  const handleAddToCart = (produit: any) => {
  lightHaptic();   // ✅ Vibration légère
  addToCart(produit);
  showToast(`${produit.nom} ajouté au panier !`, 'success');
};

  // ============ RESET FILTRES ============
  const handleResetFilters = () => {
    setSelectedPrix('all');
    setSelectedCategories([]);
    setSelectedTri('default');
    showToast('Filtres réinitialisés', 'info');
  };

  // ============ TOGGLE CATÉGORIE ============
  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Recherche</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
  <View>
    <Text style={styles.cartIcon}>🛒</Text>
    <AnimatedCartBadge 
      count={getItemCount()} 
      style={{ top: -6, right: -10, borderWidth: 2, borderColor: '#2E7D32' }}
    />
  </View>
</TouchableOpacity>
      </View>

      {/* ====== BARRE DE RECHERCHE ====== */}
      <View style={styles.searchBarContainer}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un produit..."
            placeholderTextColor="#999"
            value={searchText}
            onChangeText={setSearchText}
            autoFocus={false}
          />
          {searchText !== '' && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ====== FILTRES ====== */}
      <View style={styles.filtersContainer}>
        {/* Prix */}
        <TouchableOpacity
          style={[styles.filterBtn, selectedPrix !== 'all' && styles.filterBtnActive]}
          onPress={() => setPrixModalVisible(true)}
        >
          <Text style={[styles.filterBtnText, selectedPrix !== 'all' && styles.filterBtnTextActive]}>
            💰 Prix
          </Text>
          {selectedPrix !== 'all' && <View style={styles.filterDot} />}
        </TouchableOpacity>

        {/* Catégorie */}
        <TouchableOpacity
          style={[styles.filterBtn, selectedCategories.length > 0 && styles.filterBtnActive]}
          onPress={() => setCatModalVisible(true)}
        >
          <Text style={[styles.filterBtnText, selectedCategories.length > 0 && styles.filterBtnTextActive]}>
            📁 Catégorie
          </Text>
          {selectedCategories.length > 0 && (
            <View style={styles.filterCountBadge}>
              <Text style={styles.filterCountText}>{selectedCategories.length}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Tri */}
        <TouchableOpacity
          style={[styles.filterBtn, selectedTri !== 'default' && styles.filterBtnActive]}
          onPress={() => setTriModalVisible(true)}
        >
          <Text style={[styles.filterBtnText, selectedTri !== 'default' && styles.filterBtnTextActive]}>
            ⭐ Tri
          </Text>
        </TouchableOpacity>

        {/* Reset */}
        {activeFiltersCount > 0 && (
          <TouchableOpacity style={styles.resetBtn} onPress={handleResetFilters}>
            <Text style={styles.resetBtnText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ====== CHIPS FILTRES ACTIFS ====== */}
      {activeFiltersCount > 0 && (
        <View style={styles.chipsContainer}>
          {selectedPrix !== 'all' && (
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {PRIX_RANGES.find((r) => r.id === selectedPrix)?.label}
              </Text>
              <TouchableOpacity onPress={() => setSelectedPrix('all')}>
                <Text style={styles.chipClose}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
          {selectedCategories.map((cat) => (
            <View key={cat} style={styles.chip}>
              <Text style={styles.chipText}>{cat}</Text>
              <TouchableOpacity onPress={() => toggleCategory(cat)}>
                <Text style={styles.chipClose}>✕</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* ====== COMPTEUR RÉSULTATS ====== */}
      <View style={styles.resultsHeader}>
        <Text style={styles.resultsCount}>
          📊 {filteredAndSorted.length} produit{filteredAndSorted.length > 1 ? 's' : ''} trouvé{filteredAndSorted.length > 1 ? 's' : ''}
        </Text>
        {selectedTri !== 'default' && (
          <Text style={styles.sortIndicator}>
            {TRIS.find((t) => t.id === selectedTri)?.icon}{' '}
            {TRIS.find((t) => t.id === selectedTri)?.label}
          </Text>
        )}
      </View>

      {/* ====== RÉSULTATS ====== */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {loading && produits.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2E7D32" />
            <Text style={styles.loadingText}>Chargement...</Text>
          </View>
        ) : filteredAndSorted.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyTitle}>Aucun résultat</Text>
            <Text style={styles.emptyText}>
              Essayez d'autres mots-clés ou réinitialisez les filtres
            </Text>
            {activeFiltersCount > 0 && (
              <TouchableOpacity style={styles.emptyBtn} onPress={handleResetFilters}>
                <Text style={styles.emptyBtnText}>Réinitialiser les filtres</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.gridContainer}>
            {filteredAndSorted.map((produit) => (
              <TouchableOpacity
                key={produit.id}
                style={styles.gridCard}
                activeOpacity={0.7}
                onPress={() => {
  lightHaptic();
  navigation.navigate('ProductDetail', { product: produit });
}}
              >
                <TouchableOpacity
                  style={styles.gridFavBtnTop}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleToggleFavorite(produit);
                  }}
                >
                  <Text style={styles.gridFavBtnTopText}>
                    {isFavorite(produit.id) ? '❤️' : '🤍'}
                  </Text>
                </TouchableOpacity>

                <View style={styles.gridImageContainer}>
                  <Text style={styles.gridImageEmoji}>{produit.image}</Text>
                </View>

                <View style={styles.gridInfo}>
                  <Text style={styles.gridName} numberOfLines={1}>
                    {produit.nom}
                  </Text>
                  <Text style={styles.gridOrigin} numberOfLines={1}>
                    {produit.origine}
                  </Text>
                </View>

                <View style={styles.gridBottomRow}>
                  <Text style={styles.gridPrice}>{produit.prix}</Text>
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
        )}
      </ScrollView>

      {/* ====== MODAL PRIX ====== */}
      <Modal
        visible={prixModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPrixModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setPrixModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>💰 Filtrer par prix</Text>
              <TouchableOpacity onPress={() => setPrixModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {PRIX_RANGES.map((range) => (
              <TouchableOpacity
                key={range.id}
                style={[
                  styles.modalOption,
                  selectedPrix === range.id && styles.modalOptionSelected,
                ]}
                onPress={() => {
                  setSelectedPrix(range.id);
                  setPrixModalVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedPrix === range.id && styles.modalOptionTextSelected,
                  ]}
                >
                  {range.label}
                </Text>
                {selectedPrix === range.id && (
                  <Text style={styles.modalCheck}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ====== MODAL CATÉGORIES ====== */}
      <Modal
        visible={catModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCatModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCatModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>📁 Filtrer par catégorie</Text>
              <TouchableOpacity onPress={() => setCatModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.modalOption,
                  selectedCategories.includes(cat) && styles.modalOptionSelected,
                ]}
                onPress={() => toggleCategory(cat)}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedCategories.includes(cat) && styles.modalOptionTextSelected,
                  ]}
                >
                  {cat}
                </Text>
                {selectedCategories.includes(cat) && (
                  <Text style={styles.modalCheck}>✓</Text>
                )}
              </TouchableOpacity>
            ))}

            <TouchableOpacity
              style={styles.modalValidateBtn}
              onPress={() => setCatModalVisible(false)}
            >
              <Text style={styles.modalValidateText}>
                Valider ({selectedCategories.length})
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ====== MODAL TRI ====== */}
      <Modal
        visible={triModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTriModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setTriModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⭐ Trier les résultats</Text>
              <TouchableOpacity onPress={() => setTriModalVisible(false)}>
                <Text style={styles.modalClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {TRIS.map((tri) => (
              <TouchableOpacity
                key={tri.id}
                style={[
                  styles.modalOption,
                  selectedTri === tri.id && styles.modalOptionSelected,
                ]}
                onPress={() => {
                  setSelectedTri(tri.id);
                  setTriModalVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedTri === tri.id && styles.modalOptionTextSelected,
                  ]}
                >
                  {tri.icon} {tri.label}
                </Text>
                {selectedTri === tri.id && (
                  <Text style={styles.modalCheck}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  cartIcon: { fontSize: 26, color: 'white' },
  cartBadge: {
    position: 'absolute',
    top: -6,
    right: -10,
    backgroundColor: '#FF8C42',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#2E7D32',
  },
  cartBadgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  // ====== SEARCH BAR ======
  searchBarContainer: {
    paddingHorizontal: 15,
    paddingTop: 15,
    paddingBottom: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 25,
    paddingHorizontal: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  searchIcon: { fontSize: 18, marginRight: 8, color: '#666' },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: '#333' },
  clearIcon: { fontSize: 18, color: '#999', padding: 5 },

  // ====== FILTRES ======
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    gap: 8,
    marginBottom: 10,
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E0E0E0',
    position: 'relative',
  },
  filterBtnActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#2E7D32',
  },
  filterBtnText: { fontSize: 13, color: '#666', fontWeight: '600' },
  filterBtnTextActive: { color: '#2E7D32' },
  filterDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#FF8C42', marginLeft: 6,
  },
  filterCountBadge: {
    backgroundColor: '#FF8C42',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
    paddingHorizontal: 5,
  },
  filterCountText: { color: 'white', fontSize: 10, fontWeight: 'bold' },
  resetBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  resetBtnText: { color: '#C62828', fontSize: 16, fontWeight: 'bold' },

  // ====== CHIPS ======
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
    gap: 8,
    marginBottom: 10,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#2E7D32',
  },
  chipText: { fontSize: 12, color: '#2E7D32', fontWeight: '600', marginRight: 6 },
  chipClose: { fontSize: 14, color: '#2E7D32', fontWeight: 'bold' },

  // ====== RESULTATS HEADER ======
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  resultsCount: { fontSize: 14, color: '#666', fontWeight: '500' },
  sortIndicator: { fontSize: 12, color: '#2E7D32', fontWeight: '600' },

  // ====== SCROLL ======
  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 20, paddingHorizontal: 15 },

  loadingContainer: { padding: 40, alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 15, color: '#666' },

  emptyContainer: { padding: 40, alignItems: 'center' },
  emptyEmoji: { fontSize: 60, marginBottom: 15 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#999', textAlign: 'center', marginBottom: 20 },
  emptyBtn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 25,
    paddingVertical: 12,
    borderRadius: 25,
  },
  emptyBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

  // ====== GRILLE ======
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  gridCard: {
    width: CARD_WIDTH,
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 14,
    paddingTop: 16,
    marginBottom: 15,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 3,
  },
  gridFavBtnTop: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF8C42',
    zIndex: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
    elevation: 1,
  },
  gridFavBtnTopText: { fontSize: 15 },
  gridImageContainer: {
    width: 95,
    height: 95,
    borderRadius: 48,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    marginTop: 4,
  },
  gridImageEmoji: { fontSize: 48 },
  gridInfo: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 14,
  },
  gridName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 6,
  },
  gridOrigin: {
    fontSize: 11,
    color: '#FF8C42',
    textAlign: 'center',
  },
  gridBottomRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  gridPrice: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  gridAddBtn: {
    backgroundColor: '#FF8C42',
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  gridAddBtnText: { color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: -2 },

  // ====== MODALS ======
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    paddingBottom: 30,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  modalClose: { fontSize: 22, color: '#999', padding: 5 },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: '#F5F5F5',
  },
  modalOptionSelected: {
    backgroundColor: '#E8F5E9',
    borderWidth: 2,
    borderColor: '#2E7D32',
  },
  modalOptionText: { fontSize: 15, color: '#333' },
  modalOptionTextSelected: { color: '#2E7D32', fontWeight: 'bold' },
  modalCheck: { fontSize: 18, color: '#2E7D32' },
  modalValidateBtn: {
    backgroundColor: '#2E7D32',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  modalValidateText: { color: 'white', fontWeight: 'bold', fontSize: 15 },
});