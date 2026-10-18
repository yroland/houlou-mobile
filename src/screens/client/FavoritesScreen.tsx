import React from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, Image 
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFavorites } from '../../context/FavoriteContext';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';

export default function FavoritesScreen({ navigation }: any) {
  const { favorites, removeFromFavorites, getFavoritesCount } = useFavorites();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  // ✅ Ajout au panier avec toast
  const handleAddToCart = (item: any) => {
    addToCart({
      id: item.id,
      nom: item.name,
      prix: item.price,
      image: item.image,
      origine: item.origine,
    });
    showToast(`${item.name} ajouté au panier !`, 'success');
  };

  // ✅ Suppression avec confirmation
  const handleRemove = (item: any) => {
    Alert.alert(
      '🗑️ Retirer des favoris',
      `Voulez-vous vraiment retirer "${item.name}" de vos favoris ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer',
          style: 'destructive',
          onPress: () => {
            removeFromFavorites(item.id);
            showToast(`${item.name} retiré des favoris`, 'info');
          },
        },
      ]
    );
  };

  // ✅ Voir le détail du produit
  const handleViewDetail = (item: any) => {
    navigation.navigate('ProductDetail', {
      product: {
        id: item.id,
        nom: item.name,
        prix: item.price,
        image: item.image,
        origine: item.origine,
      },
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mes favoris</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{getFavoritesCount()}</Text>
        </View>
      </View>

      {favorites.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>❤️</Text>
          <Text style={styles.emptyTitle}>Aucun favori</Text>
          <Text style={styles.emptyText}>
            Ajoute tes produits préférés avec le cœur ❤️
          </Text>
          <TouchableOpacity 
            style={styles.shoppingBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.shoppingBtnText}>Découvrir des produits</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollContent}
          contentContainerStyle={[
            styles.scrollContentInner,
            { paddingBottom: Math.max(insets.bottom, 20) + 20 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          {favorites.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.favCard}
              activeOpacity={0.7}
              onPress={() => handleViewDetail(item)}
            >
              {/* Image */}
              <View style={styles.productImage}>
                <Text style={styles.productEmoji}>{item.image}</Text>
              </View>

              {/* Infos */}
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>
                  {item.name}
                </Text>
                <Text style={styles.productPrice}>{item.price}</Text>
                <Text style={styles.productOrigin} numberOfLines={1}>
                  {item.origine}
                </Text>
              </View>

              {/* Actions */}
              <View style={styles.actionButtons}>
                <TouchableOpacity 
                  style={styles.cartAction}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleAddToCart(item);
                  }}
                >
                  <Text style={styles.cartActionText}>🛒</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.removeAction}
                  onPress={(e) => {
                    e.stopPropagation();
                    handleRemove(item);
                  }}
                >
                  <Text style={styles.removeActionText}>🗑️</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6F0',
  },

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
  backButton: {
    fontSize: 28,
    color: 'white',
    width: 40,
    fontWeight: '500',
  },
  titre: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    flex: 1,
    textAlign: 'center',
  },
  badgeContainer: {
    backgroundColor: '#FF8C42',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 40,
    alignItems: 'center',
  },
  badgeCount: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ====== EMPTY STATE ======
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#999',
    textAlign: 'center',
    marginBottom: 30,
  },
  shoppingBtn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 30,
  },
  shoppingBtnText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },

  // ====== LISTE ======
  scrollContent: {
    flex: 1,
  },
  scrollContentInner: {
    padding: 15,
  },

  // ====== CARTE FAVORI ======
  favCard: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  productImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  productEmoji: { fontSize: 30 },
  productInfo: { flex: 1, marginRight: 8 },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  productPrice: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
    marginTop: 2,
  },
  productOrigin: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },

  // ====== ACTIONS ======
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  cartAction: {
    backgroundColor: '#FF8C42',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartActionText: { fontSize: 18 },
  removeAction: {
    backgroundColor: '#FFE0E0',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  removeActionText: { fontSize: 18 },
});