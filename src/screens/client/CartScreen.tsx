import React, { useRef, useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, Animated, PanResponder, Modal, Image // ✅ Image importée
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../components/Toast';

// ============ COMPOSANT SWIPEABLE ============
const SwipeableCartItem = ({ 
  item, 
  onRemove, 
  onQuantityChange,
  onLongPress,
}: { 
  item: any; 
  onRemove: (item: any) => void; 
  onQuantityChange: (id: number, change: number) => void;
  onLongPress: (item: any) => void;
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [isPressed, setIsPressed] = useState(false);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        return (
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy) &&
          Math.abs(gestureState.dx) > 10
        );
      },
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dx < 0) {
          translateX.setValue(gestureState.dx);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
          friction: 7,
        }).start();

        if (gestureState.dx < -100) {
          onRemove(item);
        }
      },
    })
  ).current;

  const isUrl = item.image?.startsWith('http');

  return (
    <Animated.View
      style={[
        styles.cartCardWrapper,
        { transform: [{ translateX }] },
      ]}
      {...panResponder.panHandlers}
    >
      <View style={styles.deleteBackground}>
        <Text style={styles.deleteBackgroundText}>🗑️ Supprimer</Text>
      </View>

      <TouchableOpacity
        style={[styles.cartCard, isPressed && styles.cartCardPressed]}
        activeOpacity={0.9}
        onLongPress={() => onLongPress(item)}
        delayLongPress={500}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
      >
        <View style={styles.productImage}>
          {/* ✅ CORRECTION IMAGE/EMOJI */}
          {isUrl ? (
            <Image 
              source={{ uri: item.image }} 
              style={{ width: '100%', height: '100%', borderRadius: 28 }} 
              resizeMode="cover"
            />
          ) : (
            <Text style={styles.productEmoji}>{item.image}</Text>
          )}
        </View>

        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>
            {item.name}
          </Text>
          <Text style={styles.productPrice}>{item.price}</Text>

          <View style={styles.quantityRow}>
            <TouchableOpacity 
              style={styles.qtyBtn}
              onPress={() => onQuantityChange(item.id, -1)}
            >
              <Text style={styles.qtyBtnText}>-</Text>
            </TouchableOpacity>

            <Text style={styles.qtyValue}>{item.quantity}</Text>

            <TouchableOpacity 
              style={styles.qtyBtn}
              onPress={() => onQuantityChange(item.id, 1)}
            >
              <Text style={styles.qtyBtnText}>+</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* ✅ ICÔNE CORBEILLE VISIBLE */}
        <TouchableOpacity 
          style={styles.deleteBtn}
          onPress={(e) => {
            e.stopPropagation();
            onRemove(item);
          }}
        >
          <Text style={styles.deleteText}>🗑️</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
};
// ============================================

export default function CartScreen({ navigation }: any) {
  const { items, removeFromCart, updateQuantity, getTotalPrice, getItemCount } = useCart();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [menuVisible, setMenuVisible] = useState(false);

  const total = getTotalPrice();
  const count = getItemCount();

  const handleQuantityChange = (id: number, change: number) => {
    updateQuantity(id, change);
  };

  const handleRemove = (item: any) => {
    Alert.alert(
      '🗑️ Retirer du panier',
      `Voulez-vous vraiment retirer "${item.name}" de votre panier ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Retirer',
          style: 'destructive',
          onPress: () => {
            removeFromCart(item.id);
            showToast(`${item.name} retiré du panier`, 'info');
          },
        },
      ]
    );
  };

  const handleLongPress = (item: any) => {
    setSelectedItem(item);
    setMenuVisible(true);
  };

  const closeMenu = () => {
    setMenuVisible(false);
    setSelectedItem(null);
  };

  const handleMenuAction = (action: string) => {
    const item = selectedItem;
    closeMenu();
    if (!item) return;

    switch (action) {
      case 'remove_one':
        if (item.quantity > 1) {
          updateQuantity(item.id, -1);
          showToast(`1x ${item.name} retiré`, 'info');
        } else {
          setTimeout(() => handleRemove(item), 200);
        }
        break;

      case 'add_one':
        updateQuantity(item.id, 1);
        showToast(`1x ${item.name} ajouté`, 'success');
        break;

      case 'remove_all':
        setTimeout(() => handleRemove(item), 200);
        break;

      case 'view_detail':
        navigation.navigate('ProductDetail', {
          product: {
            id: item.id,
            nom: item.name,
            prix: item.price,
            image: item.image,
            origine: '',
          },
        });
        break;
    }
  };

  const handlePassOrder = () => {
    if (items.length === 0) {
      showToast('Panier vide, ajoutez des produits', 'error');
      return;
    }
    navigation.navigate('ConfirmationCommande');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mon Panier</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{count}</Text>
        </View>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🛒</Text>
          <Text style={styles.emptyTitle}>Panier vide</Text>
          <Text style={styles.emptyText}>
            Ajoute des produits depuis l'accueil
          </Text>
          <TouchableOpacity 
            style={styles.shoppingBtn}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.shoppingBtnText}>Faire mes courses</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.swipeHint}>
            <Text style={styles.swipeHintText}>
              💡 Glissez vers la gauche, appui long, ou cliquez sur 🗑️ pour supprimer
            </Text>
          </View>

          <ScrollView 
            style={styles.scrollContent}
            contentContainerStyle={styles.scrollContentInner}
            showsVerticalScrollIndicator={false}
          >
            {items.map((item) => (
              <SwipeableCartItem
                key={item.id}
                item={item}
                onRemove={handleRemove}
                onQuantityChange={handleQuantityChange}
                onLongPress={handleLongPress}
              />
            ))}
          </ScrollView>

          <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalValue}>{total.toLocaleString()} FCFA</Text>
            </View>
            <TouchableOpacity 
              style={styles.orderBtn}
              onPress={handlePassOrder}
            >
              <Text style={styles.orderBtnText}>Passer la commande</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* MENU CONTEXTUEL */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={closeMenu}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1} 
          onPress={closeMenu}
        >
          <View style={styles.modalContent}>
            {selectedItem && (
              <View style={styles.modalHeader}>
                <View style={styles.modalProductImage}>
                  {/* ✅ CORRECTION IMAGE/EMOJI DANS LE MODAL */}
                  {selectedItem.image?.startsWith('http') ? (
                    <Image 
                      source={{ uri: selectedItem.image }} 
                      style={{ width: '100%', height: '100%', borderRadius: 25 }} 
                      resizeMode="cover"
                    />
                  ) : (
                    <Text style={styles.modalProductEmoji}>{selectedItem.image}</Text>
                  )}
                </View>
                <View style={styles.modalProductInfo}>
                  <Text style={styles.modalProductName} numberOfLines={1}>
                    {selectedItem.name}
                  </Text>
                  <Text style={styles.modalProductPrice}>
                    {selectedItem.price} × {selectedItem.quantity}
                  </Text>
                </View>
              </View>
            )}

            <View style={styles.modalDivider} />

            <TouchableOpacity 
              style={styles.modalAction}
              onPress={() => handleMenuAction('view_detail')}
            >
              <Text style={styles.modalActionIcon}>👁️</Text>
              <Text style={styles.modalActionText}>Voir le détail</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalAction}
              onPress={() => handleMenuAction('add_one')}
            >
              <Text style={styles.modalActionIcon}>➕</Text>
              <Text style={styles.modalActionText}>Ajouter 1</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalAction}
              onPress={() => handleMenuAction('remove_one')}
            >
              <Text style={styles.modalActionIcon}>➖</Text>
              <Text style={styles.modalActionText}>Retirer 1</Text>
            </TouchableOpacity>

            <View style={styles.modalDivider} />

            <TouchableOpacity 
              style={[styles.modalAction, styles.modalActionDanger]}
              onPress={() => handleMenuAction('remove_all')}
            >
              <Text style={styles.modalActionIcon}>🗑️</Text>
              <Text style={[styles.modalActionText, styles.modalActionTextDanger]}>
                Supprimer du panier
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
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
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  badgeContainer: {
    backgroundColor: '#FF8C42', borderRadius: 20, paddingHorizontal: 10,
    paddingVertical: 4, minWidth: 40, alignItems: 'center',
  },
  badgeCount: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: { fontSize: 16, color: '#999', textAlign: 'center', marginBottom: 30 },
  shoppingBtn: {
    backgroundColor: '#2E7D32', paddingHorizontal: 35,
    paddingVertical: 15, borderRadius: 30,
  },
  shoppingBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  swipeHint: {
    backgroundColor: '#FFF3E0', paddingVertical: 8, paddingHorizontal: 15,
    marginHorizontal: 15, marginTop: 15, borderRadius: 10,
    borderLeftWidth: 3, borderLeftColor: '#FF8C42',
  },
  swipeHintText: {
    fontSize: 11, color: '#E65100',
    fontStyle: 'italic', textAlign: 'center',
  },

  scrollContent: { flex: 1 },
  scrollContentInner: { padding: 15 },

  cartCardWrapper: { marginBottom: 12, position: 'relative' },
  deleteBackground: {
    position: 'absolute', top: 0, bottom: 0, right: 0,
    width: '100%', backgroundColor: '#FFEBEE', borderRadius: 15,
    justifyContent: 'center', alignItems: 'flex-end', paddingRight: 25,
  },
  deleteBackgroundText: { color: '#C62828', fontSize: 15, fontWeight: 'bold' },

  cartCard: {
    flexDirection: 'row', backgroundColor: 'white', borderRadius: 15,
    padding: 12, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  cartCardPressed: {
    backgroundColor: '#F5F5F5',
    transform: [{ scale: 0.98 }],
  },
  productImage: {
    width: 55, height: 55, borderRadius: 28, backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
    overflow: 'hidden', // ✅ Pour respecter les bords arrondis de l'image
  },
  productEmoji: { fontSize: 28 },
  productInfo: { flex: 1 },
  productName: { fontSize: 16, fontWeight: '600', color: '#333' },
  productPrice: { fontSize: 14, color: '#2E7D32', fontWeight: '500', marginTop: 4 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  qtyBtn: {
    backgroundColor: '#F0F0F0', width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center',
  },
  qtyBtnText: { fontSize: 16, fontWeight: 'bold', color: '#2E7D32' },
  qtyValue: { fontSize: 14, fontWeight: 'bold', marginHorizontal: 12, color: '#333' },

  deleteBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: '#FFEBEE',
    justifyContent: 'center', alignItems: 'center',
    marginLeft: 8,
  },
  deleteText: { fontSize: 18 },

  footer: {
    backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 5,
  },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 15,
  },
  totalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 22, fontWeight: 'bold', color: '#2E7D32' },
  orderBtn: {
    backgroundColor: '#FF8C42', padding: 15, borderRadius: 12, alignItems: 'center',
  },
  orderBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },

  // MODAL
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center', alignItems: 'center', padding: 20,
  },
  modalContent: {
    backgroundColor: 'white', borderRadius: 20,
    width: '100%', maxWidth: 350, paddingVertical: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 10, elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 10,
  },
  modalProductImage: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
    overflow: 'hidden', // ✅
  },
  modalProductEmoji: { fontSize: 26 },
  modalProductInfo: { flex: 1 },
  modalProductName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  modalProductPrice: { fontSize: 13, color: '#FF8C42', fontWeight: '600', marginTop: 2 },
  modalDivider: {
    height: 1, backgroundColor: '#F0F0F0', marginVertical: 8,
  },
  modalAction: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 14,
  },
  modalActionIcon: { fontSize: 20, marginRight: 15, width: 25 },
  modalActionText: { fontSize: 15, color: '#333', fontWeight: '500' },
  modalActionDanger: { marginTop: 4 },
  modalActionTextDanger: { color: '#C62828', fontWeight: '600' },
});