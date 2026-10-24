import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, ActivityIndicator, RefreshControl, Image // ✅ Image importée
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useFavorites } from '../../context/FavoriteContext';
import { useSupabase } from '../../context/SupabaseContext';
import { useAuth } from '../../context/AuthContext';
import { lightHaptic } from '../../utils/haptics';

type Props = {
  navigation: any;
  route: any;
};

export default function CategoryScreen({ navigation, route }: Props) {
  const { category } = route.params;
  const { addToCart } = useCart();
  const { isFavorite, addToFavorites, removeFromFavorites } = useFavorites();
  const { user: authUser } = useAuth();
  const { 
    produits, 
    loading, 
    fetchProduits,
    addToFavorites: addFavSupabase,
    removeFromFavorites: removeFavSupabase
  } = useSupabase();

  const [refreshing, setRefreshing] = useState(false);
  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  useEffect(() => {
    if (produits.length === 0) {
      fetchProduits();
    }
  }, [fetchProduits, produits.length]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchProduits();
    setRefreshing(false);
  }, [fetchProduits]);

  const filteredProducts = produits.filter(
    (produit) => produit.categorie?.toLowerCase() === category.toLowerCase()
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => {
          lightHaptic();
          navigation.goBack();
        }}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>{category}</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{filteredProducts.length}</Text>
        </View>
      </View>

      {loading && produits.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      ) : filteredProducts.length === 0 ? (
        <ScrollView
          contentContainerStyle={styles.emptyContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Aucun produit</Text>
          <Text style={styles.emptyText}>
            Aucun produit disponible dans cette catégorie
          </Text>
          <TouchableOpacity 
            style={styles.shoppingBtn}
            onPress={() => {
              lightHaptic();
              navigation.goBack();
            }}
          >
            <Text style={styles.shoppingBtnText}>Retour à l'accueil</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {filteredProducts.map((product) => {
            const isUrl = product.image?.startsWith('http');
            
            return (
              <TouchableOpacity 
                key={product.id} 
                style={styles.productCard}
                onPress={() => {
                  lightHaptic();
                  navigation.navigate('ProductDetail', { product });
                }}
              >
                {/* ✅ Image avec gestion URL/Emoji */}
                <View style={styles.productImage}>
                  {isUrl ? (
                    <Image 
                      source={{ uri: product.image }} 
                      style={{ width: '100%', height: '100%', borderRadius: 28 }} 
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={styles.productEmoji}>{product.image || '📦'}</Text>
                  )}
                </View>

                <View style={styles.productInfo}>
                  <Text style={styles.productName}>{product.nom}</Text>
                  <Text style={styles.productOrigin}>{product.origine}</Text>
                  <Text style={styles.productPrice}>{product.prix}</Text>
                </View>
                
                <View style={styles.productActions}>
                  <TouchableOpacity 
                    style={styles.favBtn}
                    onPress={async (e) => {
                      e.stopPropagation();
                      lightHaptic();
                      if (isFavorite(product.id)) {
                        removeFromFavorites(product.id);
                        await removeFavSupabase(userId, product.id);
                      } else {
                        addToFavorites(product);
                        await addFavSupabase(userId, product.id);
                      }
                    }}
                  >
                    <Text style={styles.favBtnText}>
                      {isFavorite(product.id) ? '❤️' : '🤍'}
                    </Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.addBtn}
                    onPress={(e) => {
                      e.stopPropagation();
                      lightHaptic();
                      addToCart(product);
                      Alert.alert('✅ Ajouté', `${product.nom} ajouté au panier`);
                    }}
                  >
                    <Text style={styles.addBtnText}>+</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white' },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  badgeContainer: { 
    backgroundColor: '#FF8C42', borderRadius: 20, 
    paddingHorizontal: 10, paddingVertical: 4 
  },
  badgeCount: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, color: '#666' },
  
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: { fontSize: 16, color: '#999', textAlign: 'center', marginBottom: 30 },
  shoppingBtn: { 
    backgroundColor: '#2E7D32', paddingHorizontal: 35, 
    paddingVertical: 15, borderRadius: 30 
  },
  shoppingBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  
  scrollContent: { flex: 1, padding: 15 },
  productCard: { 
    flexDirection: 'row', backgroundColor: 'white', borderRadius: 15, 
    padding: 12, marginBottom: 12, alignItems: 'center' 
  },
  productImage: { 
    width: 55, height: 55, borderRadius: 28, backgroundColor: '#F9F6F0', 
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
    overflow: 'hidden' // ✅ Pour que l'image respecte le border radius
  },
  productEmoji: { fontSize: 28 },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '600', color: '#333' },
  productOrigin: { fontSize: 12, color: '#FF8C42', marginTop: 2 },
  productPrice: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32', marginTop: 4 },
  productActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  favBtn: { 
    width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFF', 
    justifyContent: 'center', alignItems: 'center', 
    borderWidth: 1, borderColor: '#FF8C42' 
  },
  favBtnText: { fontSize: 18 },
  addBtn: { 
    backgroundColor: '#FF8C42', width: 36, height: 36, borderRadius: 18, 
    justifyContent: 'center', alignItems: 'center' 
  },
  addBtnText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
});