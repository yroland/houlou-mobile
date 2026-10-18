import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';
import {
  fetchPanierDetail,
  calculatePanierPrice,
  PanierDetail,
  PanierItem,
  PanierExtra,
} from '../../utils/paniersService';

type SelectedItem = PanierItem & { selected: boolean };
type SelectedExtra = PanierExtra & { selected: boolean };

export default function PanierDetailScreen({ navigation, route }: any) {
  const { panierId } = route.params;
  const insets = useSafeAreaInsets();
  const { addToCart, getItemCount } = useCart();
  const { showToast } = useToast();

  const [panier, setPanier] = useState<PanierDetail | null>(null);
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [selectedExtras, setSelectedExtras] = useState<SelectedExtra[]>([]);
  const [loading, setLoading] = useState(true);

  // ============ CHARGEMENT ============
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const data = await fetchPanierDetail(panierId);
      if (data) {
        setPanier(data);
        // Items : tous cochés par défaut
        setSelectedItems(
          data.items.map((item) => ({ ...item, selected: true }))
        );
        // Extras : tous décochés par défaut (ce sont des ajouts)
        setSelectedExtras(
          data.extras.map((extra) => ({ ...extra, selected: false }))
        );
      }
      setLoading(false);
    };
    load();
  }, [panierId]);

  // ============ TOGGLE ITEM ============
  const toggleItem = (itemId: number) => {
    setSelectedItems((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          if (item.obligatoire) {
            showToast(`${item.nom} est indispensable`, 'info');
            return item;
          }
          return { ...item, selected: !item.selected };
        }
        return item;
      })
    );
  };

  // ============ TOGGLE EXTRA ============
  const toggleExtra = (extraId: number) => {
    setSelectedExtras((prev) =>
      prev.map((extra) =>
        extra.id === extraId ? { ...extra, selected: !extra.selected } : extra
      )
    );
  };

  // ============ CALCUL PRIX ============
  const activeItems = selectedItems.filter((i) => i.selected);
  const activeExtras = selectedExtras.filter((e) => e.selected);

  const totalPrice = calculatePanierPrice(activeItems, activeExtras);
  const itemsTotal = activeItems.reduce((sum, i) => sum + i.prix, 0);
  const extrasTotal = activeExtras.reduce((sum, e) => sum + e.prix, 0);

  // ============ AJOUTER AU PANIER ============
  const handleAddToCart = () => {
    if (!panier) return;

    if (activeItems.length === 0) {
      showToast('Sélectionnez au moins un ingrédient', 'error');
      return;
    }

    // Construire la description
    const contenuItems = activeItems
      .map((i) => `${i.nom} (${i.quantite_defaut})`)
      .join(', ');
    const contenuExtras =
      activeExtras.length > 0
        ? ` | Extras : ${activeExtras.map((e) => `${e.nom} (${e.quantite})`).join(', ')}`
        : '';

    addToCart({
      id: panier.id + 1000,
      nom: panier.nom,
      prix: `${totalPrice.toLocaleString()} FCFA`,
      image: panier.image,
      origine: `${activeItems.length} ingrédient${activeItems.length > 1 ? 's' : ''}${
        activeExtras.length > 0 ? ` + ${activeExtras.length} extra${activeExtras.length > 1 ? 's' : ''}` : ''
      }`,
      description: contenuItems + contenuExtras,
    });

    showToast(`${panier.nom} ajouté au panier !`, 'success');
    navigation.goBack();
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Chargement...</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

  if (!panier) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Panier introuvable</Text>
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
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre} numberOfLines={1}>{panier.nom}</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Cart')}>
          <View>
            <Text style={styles.cartIcon}>🛒</Text>
            {getItemCount() > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {getItemCount() > 99 ? '99+' : getItemCount()}
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 180 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ====== HERO ====== */}
        <View style={styles.heroContainer}>
          <View style={styles.heroImageContainer}>
            <Text style={styles.heroEmoji}>{panier.image}</Text>
          </View>

          <View style={styles.heroInfo}>
            <Text style={styles.heroTitle}>{panier.nom}</Text>
            <View style={styles.heroBadges}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>👥 {panier.portions} pers.</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>⏱️ {panier.temps_preparation}</Text>
              </View>
              <View style={[styles.badge, styles.badgeOrange]}>
                <Text style={[styles.badgeText, styles.badgeTextOrange]}>
                  {panier.categorie}
                </Text>
              </View>
            </View>
            <Text style={styles.heroDescription}>{panier.description}</Text>
          </View>
        </View>

        {/* ====== INGRÉDIENTS DE BASE ====== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🧺 Ingrédients de base</Text>
            <Text style={styles.sectionCount}>
              {activeItems.length}/{selectedItems.length} sélectionné{activeItems.length > 1 ? 's' : ''}
            </Text>
          </View>

          {selectedItems.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.itemRow, !item.selected && styles.itemRowDisabled]}
              activeOpacity={item.obligatoire ? 1 : 0.7}
              onPress={() => toggleItem(item.id)}
            >
              <View style={[styles.itemImageContainer, !item.selected && styles.itemImageDisabled]}>
                <Text style={styles.itemImageEmoji}>{item.image}</Text>
              </View>

              <View style={styles.itemInfo}>
                <View style={styles.itemNameRow}>
                  <Text
                    style={[
                      styles.itemName,
                      !item.selected && styles.itemTextDisabled,
                    ]}
                  >
                    {item.nom}
                  </Text>
                  {item.obligatoire && (
                    <View style={styles.itemObligatoireBadge}>
                      <Text style={styles.itemObligatoireText}>Indispensable</Text>
                    </View>
                  )}
                </View>
                <Text
                  style={[
                    styles.itemQuantite,
                    !item.selected && styles.itemTextDisabled,
                  ]}
                >
                  {item.quantite_defaut}
                </Text>
              </View>

              <View style={styles.itemRight}>
                <Text
                  style={[
                    styles.itemPrix,
                    !item.selected && styles.itemTextDisabled,
                  ]}
                >
                  {item.prix.toLocaleString()} F
                </Text>
                <View
                  style={[
                    styles.checkbox,
                    item.selected && styles.checkboxChecked,
                    item.obligatoire && styles.checkboxObligatoire,
                  ]}
                >
                  {item.selected && (
                    <Text style={styles.checkboxIcon}>✓</Text>
                  )}
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ====== AJOUTER DES EXTRAS ====== */}
        {selectedExtras.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>➕ Ajouter au panier</Text>
              <Text style={styles.sectionCount}>
                {activeExtras.length} extra{activeExtras.length > 1 ? 's' : ''}
              </Text>
            </View>

            {selectedExtras.map((extra) => (
              <TouchableOpacity
                key={extra.id}
                style={[styles.itemRow, extra.selected && styles.itemRowExtraSelected]}
                activeOpacity={0.7}
                onPress={() => toggleExtra(extra.id)}
              >
                <View style={[styles.itemImageContainer, extra.selected && styles.itemImageExtraSelected]}>
                  <Text style={styles.itemImageEmoji}>{extra.image}</Text>
                </View>

                <View style={styles.itemInfo}>
                  <Text style={styles.itemName}>{extra.nom}</Text>
                  <Text style={styles.itemQuantite}>{extra.quantite}</Text>
                </View>

                <View style={styles.itemRight}>
                  <Text style={styles.itemPrix}>
                    +{extra.prix.toLocaleString()} F
                  </Text>
                  <View
                    style={[
                      styles.checkbox,
                      extra.selected && styles.checkboxExtraSelected,
                    ]}
                  >
                    {extra.selected && (
                      <Text style={styles.checkboxIcon}>✓</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* ====== INFO ====== */}
        <View style={styles.infoBanner}>
          <Text style={styles.infoBannerText}>
            💡 Décochez les ingrédients que vous ne souhaitez pas. Ajoutez des extras pour personnaliser votre panier repas. Le prix se met à jour automatiquement.
          </Text>
        </View>
      </ScrollView>

      {/* ====== BARRE FIXE EN BAS ====== */}
      <View style={[styles.fixedBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        {/* Récapitulatif prix */}
        <View style={styles.priceDetailRow}>
          <Text style={styles.priceDetailLabel}>Ingrédients</Text>
          <Text style={styles.priceDetailValue}>
            {itemsTotal.toLocaleString()} F
          </Text>
        </View>
        {extrasTotal > 0 && (
          <View style={styles.priceDetailRow}>
            <Text style={[styles.priceDetailLabel, styles.priceExtraLabel]}>
              Extras ({activeExtras.length})
            </Text>
            <Text style={[styles.priceDetailValue, styles.priceExtraValue]}>
              +{extrasTotal.toLocaleString()} F
            </Text>
          </View>
        )}

        <View style={styles.priceRow}>
          <Text style={styles.priceLabel}>Total</Text>
          <Text style={styles.priceValue}>
            {totalPrice.toLocaleString()} FCFA
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.addBtn, activeItems.length === 0 && styles.addBtnDisabled]}
          onPress={handleAddToCart}
          disabled={activeItems.length === 0}
        >
          <Text style={styles.addBtnText}>
            🛒 Ajouter au panier
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },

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
  cartIcon: { fontSize: 26, color: 'white' },
  cartBadge: {
    position: 'absolute', top: -6, right: -10,
    backgroundColor: '#FF8C42', borderRadius: 10,
    minWidth: 18, height: 18, justifyContent: 'center',
    alignItems: 'center', paddingHorizontal: 4,
    borderWidth: 2, borderColor: '#2E7D32',
  },
  cartBadgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  // ====== HERO ======
  heroContainer: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 5, elevation: 3,
  },
  heroImageContainer: {
    width: 140, height: 140, borderRadius: 70,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 15,
  },
  heroEmoji: { fontSize: 70 },
  heroInfo: { alignItems: 'center', width: '100%' },
  heroTitle: {
    fontSize: 24, fontWeight: 'bold', color: '#333',
    marginBottom: 10, textAlign: 'center',
  },
  heroBadges: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'center', gap: 6, marginBottom: 15,
  },
  badge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15,
  },
  badgeOrange: { backgroundColor: '#FFF3E0' },
  badgeText: { fontSize: 12, color: '#2E7D32', fontWeight: '600' },
  badgeTextOrange: { color: '#E65100' },
  heroDescription: {
    fontSize: 14, color: '#666', lineHeight: 20, textAlign: 'center',
  },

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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  sectionCount: { fontSize: 12, color: '#2E7D32', fontWeight: '600' },

  // ====== ITEM ROW ======
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 12,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  itemRowDisabled: { opacity: 0.5 },
  itemRowExtraSelected: {
    backgroundColor: '#FFF3E0',
    borderWidth: 1,
    borderColor: '#FF8C42',
  },
  itemImageContainer: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  itemImageDisabled: { backgroundColor: '#F0F0F0' },
  itemImageExtraSelected: { backgroundColor: '#FFE0B2' },
  itemImageEmoji: { fontSize: 22 },
  itemInfo: { flex: 1, marginRight: 8 },
  itemNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { fontSize: 14, fontWeight: '600', color: '#333' },
  itemQuantite: { fontSize: 12, color: '#999', marginTop: 3 },
  itemTextDisabled: { color: '#BBB', textDecorationLine: 'line-through' },
  itemObligatoireBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 8,
  },
  itemObligatoireText: { fontSize: 9, color: '#1565C0', fontWeight: 'bold' },
  itemRight: { alignItems: 'flex-end', gap: 4 },
  itemPrix: { fontSize: 13, fontWeight: '600', color: '#2E7D32' },
  checkbox: {
    width: 22, height: 22, borderRadius: 11,
    borderWidth: 2, borderColor: '#CCC',
    justifyContent: 'center', alignItems: 'center',
    backgroundColor: 'white',
  },
  checkboxChecked: {
    backgroundColor: '#2E7D32', borderColor: '#2E7D32',
  },
  checkboxObligatoire: { borderColor: '#1565C0' },
  checkboxExtraSelected: {
    backgroundColor: '#FF8C42', borderColor: '#FF8C42',
  },
  checkboxIcon: { color: 'white', fontSize: 12, fontWeight: 'bold' },

  // ====== INFO BANNER ======
  infoBanner: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 12,
    borderLeftWidth: 3,
    borderLeftColor: '#FF8C42',
  },
  infoBannerText: { fontSize: 12, color: '#E65100', lineHeight: 18 },

  // ====== FIXED BAR ======
  fixedBar: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1, shadowRadius: 3, elevation: 10,
    position: 'absolute',
    bottom: 0, left: 0, right: 0,
  },
  priceDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3,
  },
  priceDetailLabel: { fontSize: 13, color: '#999' },
  priceDetailValue: { fontSize: 13, color: '#666', fontWeight: '500' },
  priceExtraLabel: { color: '#FF8C42' },
  priceExtraValue: { color: '#FF8C42', fontWeight: '600' },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  priceLabel: { fontSize: 16, fontWeight: '600', color: '#666' },
  priceValue: { fontSize: 22, fontWeight: 'bold', color: '#2E7D32' },
  addBtn: {
    backgroundColor: '#FF8C42',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  addBtnDisabled: { backgroundColor: '#CCC' },
  addBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});