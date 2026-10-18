import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Platform 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';
import AnimatedCartBadge from '../../components/AnimatedCartBadge';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

type Props = {
  navigation: any;
  route: any;
};

export default function ProductDetailScreen({ navigation, route }: Props) {
  const { product } = route.params;
  const { addToCart, getItemCount } = useCart();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [quantity, setQuantity] = useState(1);

  const increaseQuantity = () => setQuantity(prev => prev + 1);
  const decreaseQuantity = () => {
    if (quantity > 1) setQuantity(prev => prev - 1);
  };

 const handleAddToCart = () => {
  lightHaptic();   // ✅ Vibration légère
  for (let i = 0; i < quantity; i++) {
    addToCart(product);
  }
  showToast(
    `${quantity}x ${product.nom} ajouté${quantity > 1 ? 's' : ''} au panier !`,
    'success'
  );
};

  const priceNumber = parseInt(product.prix.replace(/[^0-9]/g, ''));
  const totalPrice = priceNumber * quantity;
  const cartCount = getItemCount();

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      {/* ====== HEADER avec SafeArea + badge panier ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Text style={styles.backIcon}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Détail du produit</Text>
        
        {/* ✅ BOUTON PANIER AVEC BADGE */}
        <TouchableOpacity 
  onPress={() => navigation.navigate('Cart')} 
  style={styles.cartButton}
>
  <Text style={styles.cartIcon}>🛒</Text>
  <AnimatedCartBadge 
    count={cartCount} 
    style={{ top: -2, right: -4, borderWidth: 2, borderColor: 'white' }}
  />
</TouchableOpacity>
      </View>

      {/* ====== CONTENU SCROLLABLE PLEIN ÉCRAN ====== */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Image produit */}
        <View style={styles.imageContainer}>
          <Text style={styles.productEmoji}>{product.image}</Text>
        </View>

        {/* Infos produit */}
        <View style={styles.infoContainer}>
          <Text style={styles.productName}>{product.nom}</Text>
          
          <View style={styles.priceRow}>
            <Text style={styles.productPrice}>{product.prix}</Text>
            <View style={styles.originBadge}>
              <Text style={styles.originText}>{product.origine}</Text>
            </View>
          </View>

          <View style={styles.descriptionContainer}>
            <Text style={styles.descriptionTitle}>Description</Text>
            <Text style={styles.descriptionText}>
              {product.nom} frais et de qualité, directement du marché local. 
              Choisi avec soin pour vous offrir le meilleur goût et la meilleure fraîcheur.
              {product.origine === "Côte d'Ivoire" && " Produit 100% ivoirien."}
            </Text>
          </View>

          <View style={styles.infoGrid}>
            <View style={styles.infoCard}>
              <Text style={styles.infoEmoji}>📍</Text>
              <Text style={styles.infoLabel}>Origine</Text>
              <Text style={styles.infoValue}>{product.origine}</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoEmoji}>📦</Text>
              <Text style={styles.infoLabel}>Poids</Text>
              <Text style={styles.infoValue}>1 kg</Text>
            </View>
            <View style={styles.infoCard}>
              <Text style={styles.infoEmoji}>⭐</Text>
              <Text style={styles.infoLabel}>Qualité</Text>
              <Text style={styles.infoValue}>Extra</Text>
            </View>
          </View>
        </View>

        {/* Espace pour la barre fixe en bas */}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* ====== BARRE FIXE EN BAS ====== */}
      <View style={[styles.fixedBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <View style={styles.quantitySection}>
          <Text style={styles.quantityLabel}>Quantité</Text>
          <View style={styles.quantitySelector}>
  <AnimatedPressable
    onPress={decreaseQuantity}
    style={[styles.qtyButton, quantity <= 1 && styles.qtyButtonDisabled]}
    disabled={quantity <= 1}
    scaleTo={0.9}
  >
    <Text style={styles.qtyButtonText}>-</Text>
  </AnimatedPressable>
  
  <Text style={styles.quantityValue}>{quantity}</Text>
  
  <AnimatedPressable
    onPress={increaseQuantity}
    style={styles.qtyButton}
    scaleTo={0.9}
  >
    <Text style={styles.qtyButtonText}>+</Text>
  </AnimatedPressable>
</View>
        </View>

        <View style={styles.priceSection}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalPrice}>{totalPrice.toLocaleString()} FCFA</Text>
        </View>

        <AnimatedPressable
  onPress={handleAddToCart}
  style={styles.addButton}
  scaleTo={0.95}
>
  <Text style={styles.addButtonText}>Ajouter au panier 🛒</Text>
</AnimatedPressable>
      </View>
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
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  backButton: {
    padding: 5,
    width: 40,
  },
  backIcon: {
    fontSize: 28,
    color: '#2E7D32',
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    flex: 1,
    textAlign: 'center',
  },
  cartButton: {
    padding: 5,
    position: 'relative',
    width: 40,
    alignItems: 'flex-end',
  },
  cartIcon: {
    fontSize: 26,
    color: '#2E7D32',
  },
  // ✅ BADGE PANIER
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#FF8C42',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: 'white',
  },
  cartBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },

  // ====== SCROLL ======
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },

  // ====== IMAGE ======
  imageContainer: {
    backgroundColor: '#E8F5E9',
    margin: 20,
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  productEmoji: {
    fontSize: 120,
  },

  // ====== INFOS ======
  infoContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  productName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  productPrice: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  originBadge: {
    backgroundColor: '#FF8C42',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  originText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  descriptionContainer: {
    marginBottom: 20,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  descriptionText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  infoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  infoCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  infoEmoji: {
    fontSize: 24,
    marginBottom: 5,
  },
  infoLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },

  // ====== BARRE FIXE ======
  fixedBar: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 10,
  },
  quantitySection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  quantityLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 30,
    padding: 5,
  },
  qtyButton: {
    backgroundColor: 'white',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  qtyButtonDisabled: {
    opacity: 0.5,
  },
  qtyButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  quantityValue: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 20,
    color: '#333',
  },
  priceSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  totalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
  },
  totalPrice: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  addButton: {
    backgroundColor: '#FF8C42',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});