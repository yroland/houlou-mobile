import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TextInput, 
  TouchableOpacity, Image, RefreshControl, Dimensions,
  BackHandler, ToastAndroid, Platform, Alert // ✅ Alert ajouté ici
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoriteContext';
import { useSupabase } from '../../context/SupabaseContext';
import { useUser } from '../../context/UserContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { fetchPaniers, Panier } from '../../utils/paniersService';
import { fetchPartenaires, Partenaire } from '../../utils/partenairesService';
import AnimatedCartBadge from '../../components/AnimatedCartBadge';
import AnimatedPressable from '../../components/AnimatedPressable';
import AdsCarousel from '../../components/AdsCarousel';
import { ProductGridSkeleton, CategoriesSkeleton, SkeletonBlock } from '../../components/SkeletonLoader';
import { lightHaptic } from '../../utils/haptics';
import PromoCarousel from '../../components/PromoCarousel';
import { fetchPromotions, Promotion } from '../../utils/promotionsService';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 45) / 2;

// ✅ Catégories exclues de "Produits frais"
const CATEGORIES_EXCLUES = ['Plats préparés'];

type Props = { navigation: any };

const removeAccents = (str: string | undefined | null) => {
  if (!str) return '';
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
};

export default function HomeScreen({ navigation }: Props) {
  const { addToCart, getItemCount } = useCart();
  const { isFavorite, addToFavorites, removeFromFavorites, getFavoritesCount } = useFavorites();
  const { user } = useUser();
  const { user: authUser } = useAuth();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const { 
    produits, loading, fetchProduits,
    addToFavorites: addFavSupabase, 
    removeFromFavorites: removeFavSupabase 
  } = useSupabase();

  const [searchText, setSearchText] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [paniers, setPaniers] = useState<Panier[]>([]);
  const [partenaires, setPartenaires] = useState<Partenaire[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  useEffect(() => {
    if (produits.length === 0) fetchProduits();
  }, [fetchProduits, produits.length]);

  useEffect(() => {
  const loadPromos = async () => {
    const data = await fetchPromotions();
    setPromotions(data);
  };
  loadPromos();
}, []);

  // Charger les paniers repas
  useEffect(() => {
    const loadPaniers = async () => {
      const data = await fetchPaniers();
      setPaniers(data);
    };
    loadPaniers();
  }, []);

  // ✅ Charger les partenaires (filtrés par date d'expiration)
  useEffect(() => {
    const loadPartenaires = async () => {
      const data = await fetchPartenaires();
      const now = new Date();
      const actifs = data.filter((p) => {
        if (!p.date_expiration) return true; // Permanent
        return new Date(p.date_expiration) > now;
      });
      setPartenaires(actifs);
    };
    loadPartenaires();
  }, []);

  // ✅ GESTION DU BOUTON RETOUR (Double tap pour quitter)
  useEffect(() => {
    let backPressed = false;

    const backAction = () => {
      if (backPressed) {
        BackHandler.exitApp(); // Quitte l'appli
        return true;
      }

      backPressed = true;
      
      if (Platform.OS === 'android') {
        ToastAndroid.show("Appuyez à nouveau pour quitter l'application", ToastAndroid.SHORT);
      } else {
        // Pour iOS (même si le bouton retour physique n'existe pas, c'est une sécurité)
        Alert.alert("Quitter", "Appuyez à nouveau pour quitter l'application");
      }

      setTimeout(() => {
        backPressed = false;
      }, 2000); // Le délai de 2 secondes pour appuyer à nouveau

      return true; // Empêche l'action par défaut (revenir en arrière)
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction
    );

    return () => backHandler.remove();
  }, []);

    // ✅ GESTION DU BOUTON RETOUR (Seulement quand on est sur le HomeScreen)
  useFocusEffect(
    useCallback(() => {
      let backPressed = false;

      const backAction = () => {
        if (backPressed) {
          BackHandler.exitApp(); // Quitte l'appli
          return true;
        }

        backPressed = true;
        
        if (Platform.OS === 'android') {
          ToastAndroid.show("Appuyez à nouveau pour quitter l'application", ToastAndroid.SHORT);
        } else {
          Alert.alert("Quitter", "Appuyez à nouveau pour quitter l'application");
        }

        setTimeout(() => {
          backPressed = false;
        }, 2000); // Le délai de 2 secondes

        return true; // Empêche l'action par défaut (revenir en arrière)
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );

      // ✅ Quand on quitte l'écran (ex: on va sur ProductDetail), on désactive l'écouteur
      // pour que le bouton retour marche normalement.
      return () => backHandler.remove();
    }, [])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProduits();
    const paniersData = await fetchPaniers();
    const partenairesData = await fetchPartenaires();
    const now = new Date();
    const actifs = partenairesData.filter((p) => {
      if (!p.date_expiration) return true;
      return new Date(p.date_expiration) > now;
    });
    setPaniers(paniersData);
    setPartenaires(actifs);
    setRefreshing(false);
  }, [fetchProduits]);

  const filteredProduits = (produits || [])
    .filter((p) => !CATEGORIES_EXCLUES.includes(p.categorie || ''))
    .filter((produit) =>
      removeAccents(produit.nom).includes(removeAccents(searchText))
    );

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
      showToast('Erreur de synchronisation', 'error');
    }
  };

  const handleAddToCart = (produit: any) => {
    addToCart(produit);
    showToast(`${produit.nom} ajouté au panier !`, 'success');
  };

  // ============ SKELETON LOADING ============
  if (loading && produits.length === 0) {
    return (
      <View style={styles.mainContainer}>
        <StatusBar style="light" />
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <View style={styles.logoContainer}>
            <Text style={styles.logo}>🛒</Text>
            <Text style={styles.titre}>HOULOU</Text>
          </View>
          <Text style={styles.slogan}>Faire ton marché autrement</Text>
          <Text style={styles.sloganAdjoukrou}>mɔ́ jɛ̀lɛ̀</Text>
        </View>
        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <SkeletonBlock width="90%" height={50} borderRadius={15} style={{ margin: 15, alignSelf: 'center' }} />
          <Text style={styles.sectionTitre}>Catégories</Text>
          <CategoriesSkeleton />
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitreInline}>Produits frais du jour</Text>
          </View>
          <ProductGridSkeleton count={4} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.mainContainer}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.logoContainer}>
          <Text style={styles.logo}>🛒</Text>
          <Text style={styles.titre}>HOULOU</Text>
        </View>
        <Text style={styles.slogan}>Faire ton marché autrement</Text>
        <Text style={styles.sloganAdjoukrou}>mɔ́ jɛ̀lɛ̀</Text>

        <View style={styles.rechercheRow}>
          <TouchableOpacity 
            style={styles.hamburgerBtn}
            onPress={() => {
              lightHaptic();
              navigation.openDrawer();
            }}
          >
            <Text style={styles.hamburgerIcon}>☰</Text>
          </TouchableOpacity>

          <View style={styles.rechercheContainer}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.recherche}
              placeholder="Entrez le nom d'un produit"
              placeholderTextColor="#999"
              value={searchText}
              onChangeText={setSearchText}
            />
            {searchText !== '' && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <Text style={styles.clearIcon}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>

      {/* ====== CONTENU SCROLLABLE ====== */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.welcomeCard}>
          <Text style={styles.welcomeText}>
            Bienvenue dans ton marché à la maison
          </Text>
        </View>

        {/* ====== CARROUSEL PUB PARTENAIRES ====== */}
        {partenaires.length > 0 && (
          <AdsCarousel
            partenaires={partenaires}
            onPress={(partenaire) =>
              navigation.navigate('PartenaireDetail', { partenaireId: partenaire.id })
            }
          />
        )}

        {searchText !== '' && filteredProduits.length === 0 && (
          <View style={styles.noResult}>
            <Text style={styles.noResultEmoji}>🔍</Text>
            <Text style={styles.noResultText}>Aucun produit trouvé</Text>
            <Text style={styles.noResultSubText}>Essaie un autre mot-clé</Text>
          </View>
        )}

        {/* ====== CATÉGORIES ====== */}
        <Text style={styles.sectionTitre}>Catégories</Text>
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false} 
          style={styles.categoriesContainer}
        >
          {[
            { nom: 'Fruits', icone: '🍌' },
            { nom: 'Légumes', icone: '🍅' },
            { nom: 'Céréales', icone: '🌾' },
            { nom: 'Épicerie', icone: '🥫' },
            { nom: 'Boissons', icone: '🧃' },
            { nom: 'Fraîcheur', icone: '🥩' },
            { nom: 'Plats préparés', icone: '🍛' },
          ].map((categorie, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.categorieCard}
              onPress={() => {
                lightHaptic();
                navigation.navigate('Category', { category: categorie.nom });
              }}
            >
              <View style={styles.categorieIcon}>
                <Text style={styles.categorieIconTexte}>{categorie.icone}</Text>
              </View>
              <Text style={styles.categorieNom}>{categorie.nom}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* ====== PRODUITS FRAIS ====== */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitreInline}>Produits frais du jour</Text>
          <TouchableOpacity onPress={() => {
  lightHaptic();
  navigation.navigate('ProductList');
}}>
  <Text style={styles.voirTout}>Voir tout →</Text>
</TouchableOpacity>
        </View>

        {filteredProduits.length === 0 && searchText === '' && (
          <View style={styles.noResult}>
            <Text style={styles.noResultEmoji}>📦</Text>
            <Text style={styles.noResultText}>Aucun produit disponible</Text>
            <Text style={styles.noResultSubText}>Tire vers le bas pour recharger</Text>
          </View>
        )}

        <View style={styles.gridContainer}>
          {filteredProduits.map((produit) => (
            <TouchableOpacity 
              key={produit.id} 
              style={styles.gridCard}
              onPress={() => {
                lightHaptic();
                navigation.navigate('ProductDetail', { product: produit });
              }}
              activeOpacity={0.7}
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
      style={{ width: '100%', height: '100%', borderRadius: 48 }}
      resizeMode="cover"
    />
  ) : (
    <Text style={styles.gridImageEmoji}>{produit.image || '📦'}</Text>
  )}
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

        {/* ====== CARROUSEL PROMOS ====== */}
{promotions.length > 0 && (
  <>
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitreInline}>🎁 Offres spéciales</Text>
    </View>
    <PromoCarousel
      promotions={promotions}
      onPress={(promo) =>
        navigation.navigate('PromoDetail', { promotionId: promo.id })
      }
    />
  </>
)}

        {/* ====== PANIER REPAS ====== */}
        {paniers.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitreInline}>🍲 Panier Repas</Text>
              <TouchableOpacity onPress={() => {
  lightHaptic();
  navigation.navigate('ProductList');
}}>
  <Text style={styles.voirTout}>Voir tout →</Text>
</TouchableOpacity>
            </View>

            <View style={styles.paniersGridContainer}>
              {paniers.map((panier) => (
                <TouchableOpacity
                  key={panier.id}
                  style={styles.panierCard}
                  activeOpacity={0.7}
                  onPress={() => {
                    lightHaptic();
                    navigation.navigate('PanierDetail', { panierId: panier.id });
                  }}
                >
                  <View style={styles.panierImageContainer}>
                    <Text style={styles.panierImageEmoji}>{panier.image}</Text>
                  </View>

                  <View style={styles.panierInfo}>
                    <Text style={styles.panierNom} numberOfLines={1}>
                      {panier.nom}
                    </Text>
                    <Text style={styles.panierCategorie} numberOfLines={1}>
                      {panier.categorie} • {panier.temps_preparation}
                    </Text>
                    <Text style={styles.panierPrix}>
                      {panier.prix_base.toLocaleString()} FCFA
                    </Text>
                  </View>

                  <View style={styles.panierFooter}>
                    <View style={styles.panierPortionsBadge}>
                      <Text style={styles.panierPortionsText}>👥 {panier.portions}</Text>
                    </View>
                    <Text style={styles.panierArrow}>→</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ====== BOTTOM NAV ====== */}
      <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Compte');
          }}
        >
          {user.photo ? (
            <Image source={{ uri: user.photo }} style={styles.navAvatar} />
          ) : (
            <Text style={styles.navIcon}>👤</Text>
          )}
          <Text style={styles.navText}>Compte</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Search');
          }}
        >
          <Text style={styles.navIcon}>🔍</Text>
          <Text style={styles.navText}>Recherche</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Cart');
          }}
        >
          <View>
            <Text style={styles.navIcon}>🛒</Text>
            <AnimatedCartBadge count={getItemCount()} />
          </View>
          <Text style={styles.navText}>Panier</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Favorites');
          }}
        >
          <View>
            <Text style={styles.navIcon}>❤️</Text>
            <AnimatedCartBadge count={getFavoritesCount()} />
          </View>
          <Text style={styles.navText}>Favoris</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.navItem}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Commandes');
          }}
        >
          <Text style={styles.navIcon}>📦</Text>
          <Text style={styles.navText}>Commandes</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 20, paddingBottom: 20,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 5, elevation: 5,
  },
  logoContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 5 },
  logo: { fontSize: 32, marginRight: 8 },
  titre: { fontSize: 36, fontWeight: 'bold', color: 'white', letterSpacing: 2 },
  slogan: { fontSize: 16, color: 'rgba(255,255,255,0.95)', textAlign: 'center', fontWeight: '500' },
  sloganAdjoukrou: { fontSize: 14, color: 'rgba(255,255,255,0.8)', textAlign: 'center', fontStyle: 'italic', marginBottom: 15 },
  rechercheRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  hamburgerBtn: {
    width: 45, height: 45, justifyContent: 'center', alignItems: 'center',
    marginRight: 8, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)',
  },
  hamburgerIcon: { fontSize: 24, color: 'white', fontWeight: 'bold' },
  rechercheContainer: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'white', borderRadius: 25, paddingHorizontal: 15,
  },
  searchIcon: { fontSize: 18, marginRight: 8, color: '#666' },
  recherche: { flex: 1, padding: 12, fontSize: 16, color: '#333' },
  clearIcon: { fontSize: 18, color: '#999', padding: 5 },

  scrollView: { flex: 1 },
  scrollContent: { paddingBottom: 20 },

  welcomeCard: { backgroundColor: '#FF8C42', margin: 15, padding: 15, borderRadius: 15 },
  welcomeText: { color: 'white', fontSize: 16, fontWeight: '600', textAlign: 'center' },

  noResult: { alignItems: 'center', padding: 30 },
  noResultEmoji: { fontSize: 50, marginBottom: 10 },
  noResultText: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  noResultSubText: { fontSize: 14, color: '#999', textAlign: 'center' },

  sectionTitre: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32', marginLeft: 15, marginTop: 15, marginBottom: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 15, marginTop: 15, marginBottom: 10 },
  sectionTitreInline: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
  voirTout: { color: '#FF8C42', fontSize: 14, fontWeight: '600' },

  categoriesContainer: { paddingLeft: 15, paddingRight: 5 },
  categorieCard: { alignItems: 'center', marginRight: 15, width: 70 },
  categorieIcon: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center', marginBottom: 5,
    borderWidth: 2, borderColor: '#FF8C42',
  },
  categorieIconTexte: { fontSize: 30 },
  categorieNom: { fontSize: 12, color: '#666', fontWeight: '500' },

  // ====== GRILLE PRODUITS ======
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 15,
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
    shadowOpacity: 0.08, shadowRadius: 5, elevation: 3,
  },
  gridFavBtnTop: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
  },
  gridFavBtnInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FF8C42',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.05, shadowRadius: 1, elevation: 1,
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
    shadowColor: '#FF8C42',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 3, elevation: 3,
  },
  gridAddBtnText: { color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: -2 },

  // ====== PANIER REPAS ======
  paniersGridContainer: {
    flexDirection: 'row', flexWrap: 'wrap',
    paddingHorizontal: 15, justifyContent: 'space-between',
  },
  panierCard: {
    width: CARD_WIDTH,
    backgroundColor: 'white', borderRadius: 18,
    padding: 14, marginBottom: 15, alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08, shadowRadius: 5, elevation: 3,
  },
  panierImageContainer: {
    width: 95, height: 95, borderRadius: 48,
    backgroundColor: '#FFF3E0',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 14, marginTop: 4,
  },
  panierImageEmoji: { fontSize: 48 },
  panierInfo: { width: '100%', alignItems: 'center', marginBottom: 12 },
  panierNom: { fontSize: 15, fontWeight: '600', color: '#333', textAlign: 'center', marginBottom: 4 },
  panierCategorie: { fontSize: 11, color: '#FF8C42', textAlign: 'center', marginBottom: 6 },
  panierPrix: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  panierFooter: {
    flexDirection: 'row', width: '100%',
    justifyContent: 'space-between', alignItems: 'center',
  },
  panierPortionsBadge: {
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
  },
  panierPortionsText: { fontSize: 11, color: '#2E7D32', fontWeight: '600' },
  panierArrow: { fontSize: 18, color: '#FF8C42', fontWeight: 'bold' },

  promoBanner: { backgroundColor: '#A65E2E', margin: 15, padding: 20, borderRadius: 15, alignItems: 'center' },
  promoTitre: { color: 'white', fontSize: 20, fontWeight: 'bold', marginBottom: 5 },
  promoTexte: { color: 'white', fontSize: 14, marginBottom: 15, opacity: 0.9 },
  promoBtn: { backgroundColor: 'white', paddingHorizontal: 25, paddingVertical: 10, borderRadius: 25 },
  promoBtnTexte: { color: '#A65E2E', fontWeight: 'bold', fontSize: 14 },

  bottomNav: {
    flexDirection: 'row', justifyContent: 'space-around',
    backgroundColor: 'white', paddingTop: 12,
    borderTopWidth: 1, borderTopColor: '#F0F0F0', elevation: 10,
  },
  navItem: { alignItems: 'center' },
  navIcon: { fontSize: 22, marginBottom: 2 },
  navAvatar: { width: 24, height: 24, borderRadius: 12, marginBottom: 2, borderWidth: 1, borderColor: '#2E7D32' },
  navText: { fontSize: 11, color: '#999' },
});