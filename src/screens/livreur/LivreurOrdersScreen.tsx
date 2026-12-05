import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl, Modal, Image // ✅ Image ajouté
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLivreur } from '../../context/LivreurContext';
import { useToast } from '../../components/Toast';
import { supabaseFetch } from '../../context/SupabaseContext';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

export default function LivreurOrdersScreen({ navigation }: any) {
  const { livreur, availableOrders, acceptOrder, reloadLivreur } = useLivreur();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingOrderId, setLoadingOrderId] = useState<number | null>(null);

  // ✅ State pour le modal
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [modalItems, setModalItems] = useState<any[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // ============ REFRESH ============
  const onRefresh = async () => {
    setRefreshing(true);
    await reloadLivreur();
    setRefreshing(false);
  };

  // ============ OUVRIR LE MODAL DÉTAIL ============
  const handleViewDetail = async (order: any) => {
    lightHaptic();
    setSelectedOrder(order);
    setModalVisible(true);
    setLoadingItems(true);

    try {
      const itemsData = await supabaseFetch(
        `items_commande?select=*,produits(nom,image,prix)&commande_id=eq.${order.id}`
      );
      setModalItems(itemsData || []);
    } catch (err: any) {
      console.error('❌ Erreur items:', err.message);
      setModalItems([]);
    } finally {
      setLoadingItems(false);
    }
  };

  // ============ FERMER LE MODAL ============
  const closeModal = () => {
    setModalVisible(false);
    setSelectedOrder(null);
    setModalItems([]);
  };

  // ============ ACCEPTER DEPUIS LE MODAL ============
  const handleAcceptFromModal = async () => {
    if (!selectedOrder) return;
    closeModal();
    setTimeout(() => handleAccept(selectedOrder), 300);
  };

  // ============ ACCEPTER UNE COURSE ============
  const handleAccept = async (order: any) => {
    lightHaptic();

    if (!livreur) return;

    if (livreur.solde < livreur.solde_minimum) {
      Alert.alert(
        '⚠️ Solde insuffisant',
        `Votre solde actuel est de ${livreur.solde} FCFA.\n\nMinimum requis : ${livreur.solde_minimum} FCFA.\n\nRechargez votre compte pour accepter cette course.`,
        [
          { text: 'Annuler', style: 'cancel' },
          {
            text: '💰 Recharger',
            onPress: () => navigation.navigate('LivreurDashboard'),
          },
        ]
      );
      return;
    }

    const commission = Math.round((order.reward * livreur.taux_commission) / 100);
    const nouveauSolde = livreur.solde - commission;

    Alert.alert(
      '🛒 Récupérer la course ?',
      `📍 ${order.adresse}\n\n` +
      `💰 Frais : ${order.reward?.toLocaleString()} FCFA\n` +
      `💸 Commission (${livreur.taux_commission}%) : ${commission.toLocaleString()} FCFA\n` +
      `💳 Nouveau solde : ${nouveauSolde.toLocaleString()} FCFA` +
      (order.coursier_nom
        ? `\n\n🏃 Préparée par : ${order.coursier_nom}\n📞 ${order.coursier_telephone || '—'}`
        : ''),
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: '🛒 Récupérer',
          onPress: async () => {
            setLoadingOrderId(order.id);
            const success = await acceptOrder(order.id);
            setLoadingOrderId(null);

            if (success) {
              showToast(
                `Course récupérée ! -${commission} FCFA de commission`,
                'success'
              );
              navigation.replace('LivreurTracking', { orderId: order.id });
            } else {
              showToast('Impossible de récupérer la course', 'error');
            }
          },
        },
      ]
    );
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
        <Text style={styles.titre}>Courses à récupérer</Text>
        <View style={styles.badgeHeader}>
          <Text style={styles.badgeHeaderText}>{availableOrders.length}</Text>
        </View>
      </View>

      {/* SOLDE BAR */}
      {livreur && (
        <View style={styles.soldeBar}>
          <Text style={styles.soldeBarLabel}>💰 Mon solde</Text>
          <Text style={[
            styles.soldeBarValue,
            livreur.solde < livreur.solde_minimum && styles.soldeBarValueDanger,
          ]}>
            {livreur.solde.toLocaleString()} FCFA
          </Text>
        </View>
      )}

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {availableOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyTitle}>Aucune course prête</Text>
            <Text style={styles.emptyText}>
              {livreur?.is_online
                ? 'Aucune course préparée pour le moment.\nLes coursiers sont en train de faire les courses.\nTirez vers le bas pour actualiser.'
                : 'Passez en ligne pour voir les courses prêtes.'}
            </Text>
            <AnimatedPressable onPress={onRefresh} style={styles.refreshBtn}>
              <Text style={styles.refreshBtnText}>🔄 Actualiser</Text>
            </AnimatedPressable>
          </View>
        ) : (
          <>
            <Text style={styles.subtitle}>
              {availableOrders.length} course{availableOrders.length > 1 ? 's' : ''} prête{availableOrders.length > 1 ? 's' : ''} à récupérer
            </Text>

            {availableOrders.map((order) => {
              const commission = livreur
                ? Math.round((order.reward || 0) * livreur.taux_commission / 100)
                : 0;
              const isProcessing = loadingOrderId === order.id;

              return (
                <View key={order.id} style={styles.orderCard}>
                  {/* ✅ Zone cliquable pour voir les articles */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleViewDetail(order)}
                  >
                    <View style={styles.orderHeader}>
                      <Text style={styles.orderRef}>
                        N° {order.reference || order.id}
                      </Text>
                      <View style={styles.rewardBadge}>
                        <Text style={styles.rewardBadgeText}>
                          💰 {order.reward?.toLocaleString()} F
                        </Text>
                      </View>
                    </View>

                    <View style={styles.preteBadge}>
                      <Text style={styles.preteBadgeText}>
                        🛒 Courses prêtes à récupérer
                      </Text>
                    </View>

                    {order.coursier_nom && (
                      <View style={styles.coursierInfo}>
                        <Text style={styles.coursierInfoIcon}>🏃</Text>
                        <Text style={styles.coursierInfoText} numberOfLines={1}>
                          Préparée par {order.coursier_nom}
                        </Text>
                      </View>
                    )}

                    <View style={styles.orderAddressRow}>
                      <Text style={styles.orderAddressIcon}>📍</Text>
                      <Text style={styles.orderAddress} numberOfLines={2}>
                        {order.adresse}
                      </Text>
                    </View>

                    <View style={styles.orderDetails}>
                      {order.distance && (
                        <View style={styles.orderDetailItem}>
                          <Text style={styles.orderDetailIcon}>📏</Text>
                          <Text style={styles.orderDetailText}>{order.distance}</Text>
                        </View>
                      )}
                      <View style={styles.orderDetailItem}>
                        <Text style={styles.orderDetailIcon}>🕐</Text>
                        <Text style={styles.orderDetailText}>
                          {new Date(order.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.commissionRow}>
                      <Text style={styles.commissionLabel}>
                        Commission ({livreur?.taux_commission || 15}%)
                      </Text>
                      <Text style={styles.commissionValue}>
                        -{commission.toLocaleString()} F
                      </Text>
                    </View>

                    {/* Hint visuel */}
                    <View style={styles.viewDetailHint}>
                      <Text style={styles.viewDetailHintText}>
                        👁️ Appuyez pour voir les articles
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <AnimatedPressable
                    onPress={() => handleAccept(order)}
                    style={[
                      styles.acceptBtn,
                      isProcessing && styles.acceptBtnLoading,
                    ]}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <Text style={styles.acceptBtnText}>
                        🛒 Récupérer la course
                      </Text>
                    )}
                  </AnimatedPressable>
                </View>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* ✅ MODAL DÉTAIL ARTICLES */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeModal}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={closeModal}
        >
          <View style={styles.modalContent}>
            {/* Header modal */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                🛒 Articles de la course
              </Text>
              <TouchableOpacity onPress={closeModal} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseText}>✕</Text>
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <Text style={styles.modalRef}>
                N° {selectedOrder.reference || selectedOrder.id}
              </Text>
            )}

            {/* Liste articles */}
            <ScrollView style={styles.modalItemsScroll}>
              {loadingItems ? (
                <View style={styles.modalLoading}>
                  <ActivityIndicator size="large" color="#2E7D32" />
                  <Text style={styles.modalLoadingText}>Chargement...</Text>
                </View>
              ) : modalItems.length === 0 ? (
                <Text style={styles.modalEmptyText}>
                  Aucun article dans cette commande
                </Text>
              ) : (
               modalItems.map((item, idx) => (
                  <View key={item.id || idx} style={styles.modalItemRow}>
                    <View style={styles.modalItemNumber}>
                      <Text style={styles.modalItemNumberText}>{idx + 1}</Text>
                    </View>
                    <View style={styles.modalItemInfo}>
                      <Text style={styles.modalItemName}>
                        {item.produits?.nom || 'Produit'}
                      </Text>
                      <Text style={styles.modalItemQty}>
                        Quantité : {item.quantite || 1}
                      </Text>
                    </View>
                    {/* ✅ Gestion de l'image du produit */}
                    {item.produits?.image ? (
                      <Image 
                        source={{ uri: item.produits.image }} 
                        style={styles.modalItemImage} 
                      />
                    ) : (
                      <Text style={styles.modalItemIcon}>📦</Text>
                    )}
                  </View>
                ))
              )}
            </ScrollView>

            {/* Bouton récupérer dans le modal */}
            <AnimatedPressable
              onPress={handleAcceptFromModal}
              style={styles.modalAcceptBtn}
            >
              <Text style={styles.modalAcceptBtnText}>
                🛒 Récupérer cette course
              </Text>
            </AnimatedPressable>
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
  titre: { fontSize: 18, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  badgeHeader: {
    backgroundColor: '#FF8C42', borderRadius: 20,
    paddingHorizontal: 10, paddingVertical: 4,
    minWidth: 40, alignItems: 'center',
  },
  badgeHeaderText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  soldeBar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F0F0F0',
  },
  soldeBarLabel: { fontSize: 13, color: '#666', fontWeight: '600' },
  soldeBarValue: { fontSize: 16, color: '#2E7D32', fontWeight: 'bold' },
  soldeBarValueDanger: { color: '#C62828' },
  scrollContent: { padding: 15 },
  emptyContainer: { alignItems: 'center', padding: 40, marginTop: 40 },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 20, marginBottom: 25 },
  refreshBtn: { backgroundColor: '#2E7D32', paddingHorizontal: 30, paddingVertical: 12, borderRadius: 25 },
  refreshBtnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  subtitle: { fontSize: 13, color: '#666', marginBottom: 15, fontWeight: '500' },
  orderCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  orderHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginBottom: 12, paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  orderRef: { fontSize: 14, fontWeight: 'bold', color: '#FF8C42' },
  rewardBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  rewardBadgeText: { fontSize: 13, color: '#2E7D32', fontWeight: 'bold' },
  preteBadge: {
    alignSelf: 'flex-start', backgroundColor: '#E8F5E9',
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12,
    marginBottom: 10, borderWidth: 1, borderColor: '#2E7D32',
  },
  preteBadgeText: { fontSize: 12, color: '#2E7D32', fontWeight: 'bold' },
  coursierInfo: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F0F7FF', paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 10, marginBottom: 10, gap: 8,
  },
  coursierInfoIcon: { fontSize: 16 },
  coursierInfoText: { flex: 1, fontSize: 13, color: '#2196F3', fontWeight: '600' },
  orderAddressRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  orderAddressIcon: { fontSize: 16, marginRight: 8 },
  orderAddress: { flex: 1, fontSize: 14, color: '#333', lineHeight: 19, fontWeight: '500' },
  orderDetails: { flexDirection: 'row', gap: 15, marginBottom: 12 },
  orderDetailItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  orderDetailIcon: { fontSize: 13 },
  orderDetailText: { fontSize: 12, color: '#666' },
  commissionRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 8, paddingHorizontal: 12,
    backgroundColor: '#FFF3E0', borderRadius: 8, marginBottom: 12,
  },
  commissionLabel: { fontSize: 12, color: '#E65100', fontWeight: '600' },
  commissionValue: { fontSize: 13, color: '#C62828', fontWeight: 'bold' },
  viewDetailHint: {
    backgroundColor: '#F0F7FF',
    paddingVertical: 8, paddingHorizontal: 10,
    borderRadius: 8, marginBottom: 12,
    alignItems: 'center',
  },
  viewDetailHintText: { fontSize: 12, color: '#2196F3', fontWeight: '600' },
  acceptBtn: {
    backgroundColor: '#2E7D32', padding: 14, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', minHeight: 48,
  },
  acceptBtnLoading: { opacity: 0.7 },
  acceptBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },

  // ===== MODAL =====
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 25, borderTopRightRadius: 25,
    paddingTop: 20, paddingHorizontal: 20,
    paddingBottom: 30,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  modalCloseBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center', alignItems: 'center',
  },
  modalCloseText: { fontSize: 18, color: '#666', fontWeight: 'bold' },
  modalRef: {
    fontSize: 14, color: '#FF8C42',
    fontWeight: '600', marginBottom: 15,
  },
  modalItemsScroll: { maxHeight: 350 },
  modalLoading: { alignItems: 'center', padding: 30 },
  modalLoadingText: { marginTop: 10, color: '#999' },
  modalEmptyText: {
    fontSize: 14, color: '#999', textAlign: 'center',
    paddingVertical: 30,
  },
    modalItemImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  modalItemRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  modalItemNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  modalItemNumberText: { fontSize: 13, fontWeight: 'bold', color: '#2E7D32' },
  modalItemInfo: { flex: 1 },
  modalItemName: { fontSize: 14, fontWeight: '600', color: '#333' },
  modalItemQty: { fontSize: 12, color: '#666', marginTop: 3 },
  modalItemIcon: { fontSize: 26 },
  modalAcceptBtn: {
    backgroundColor: '#2E7D32',
    padding: 16, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    marginTop: 15, minHeight: 54,
  },
  modalAcceptBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});