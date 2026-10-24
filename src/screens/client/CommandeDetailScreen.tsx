import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  ActivityIndicator, Alert, Linking, RefreshControl, Image // ✅ Image importée
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { useToast } from '../../components/Toast';

type ItemCommande = {
  id: number;
  produit_id: number;
  quantite: number;
  prix_unitaire: string;
  produits?: { // ✅ Ajout du type pour la jointure
    nom: string;
    image: string;
  };
};

type CommandeDetail = {
  id: number;
  adresse: string;
  telephone: string;
  total: number;
  status: string;
  created_at: string;
  instructions?: string;
  mode_paiement?: string;
};

export default function CommandeDetailScreen({ navigation, route }: any) {
  const { commandeId } = route.params;
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();

  const [commande, setCommande] = useState<CommandeDetail | null>(null);
  const [items, setItems] = useState<ItemCommande[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ============ CHARGEMENT ============
  const fetchDetail = useCallback(async () => {
    try {
      setLoading(true);
      console.log('🔍 Chargement détail commande:', commandeId);

      // 1. Charger la commande
      const commandeData = await supabaseFetch(
        `commandes?select=*&id=eq.${commandeId}`
      );

      if (!commandeData || commandeData.length === 0) {
        Alert.alert('Erreur', 'Commande introuvable');
        navigation.goBack();
        return;
      }

      setCommande(commandeData[0]);

      // 2. Charger les items AVEC LES INFOS DU PRODUIT (nom + image)
      // ✅ CORRECTION ICI : on ajoute produits(nom,image)
      const itemsData = await supabaseFetch(
        `items_commande?select=id,produit_id,quantite,prix_unitaire,produits(nom,image)&commande_id=eq.${commandeId}`
      );

      console.log('✅ Items chargés:', itemsData?.length || 0);
      setItems(itemsData || []);
    } catch (err: any) {
      console.error('❌ Erreur chargement détail:', err.message);
      Alert.alert('Erreur', 'Impossible de charger le détail');
    } finally {
      setLoading(false);
    }
  }, [commandeId, navigation]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDetail();
    setRefreshing(false);
  }, [fetchDetail]);

  // ============ HELPERS ============
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en_attente': return '#FF8C42';
      case 'confirmee': return '#2196F3';
      case 'en_cours': return '#FF8C42';
      case 'en_livraison': return '#2196F3';
      case 'livré': return '#2E7D32';
      case 'annulé': return '#f44336';
      default: return '#999';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'en_attente': return '⏳ En attente';
      case 'confirmee': return '✅ Confirmée';
      case 'en_cours': return '🛒 Préparation en cours';
      case 'en_livraison': return '🛵 En cours de livraison';
      case 'livré': return '✅ Livré';
      case 'annulé': return '❌ Annulé';
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const parsePrice = (price: string | number) => {
    if (typeof price === 'number') return price;
    return parseInt(price.replace(/[^0-9]/g, ''), 10) || 0;
  };

  // ============ ACTIONS ============
  const handleCall = (phone: string) => {
    Linking.openURL(`tel:${phone}`);
  };

  const handleSuivre = () => {
    navigation.navigate('SuiviCommande', { commandeId });
  };

  const handleRecontacter = () => {
    Alert.alert(
      '💬 Contacter le support',
      'Comment souhaitez-vous nous contacter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'WhatsApp',
          onPress: () =>
            Linking.openURL(
              `https://wa.me/2250700000000?text=Reclamation commande N°${commandeId}`
            ),
        },
        {
          text: 'Appeler',
          onPress: () => handleCall('+2250700000000'),
        },
      ]
    );
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Détail commande</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </View>
    );
  }

  if (!commande) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Détail commande</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Text style={styles.emptyText}>Commande introuvable</Text>
        </View>
      </View>
    );
  }

  // Calcul sous-total (hors frais de livraison)
  const sousTotal = items.reduce(
    (sum, item) => sum + parsePrice(item.prix_unitaire) * item.quantite,
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Commande N°{commande.id}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.statusCard,
            { backgroundColor: getStatusColor(commande.status) + '15' },
          ]}
        >
          <Text style={styles.statusIcon}>
            {commande.status === 'livré' ? '✅' :
             commande.status === 'annulé' ? '❌' :
             commande.status === 'en_livraison' ? '🛵' :
             commande.status === 'en_cours' ? '🛒' :
             commande.status === 'confirmee' ? '✅' : '⏳'}
          </Text>
          <Text
            style={[styles.statusLabel, { color: getStatusColor(commande.status) }]}
          >
            {getStatusLabel(commande.status)}
          </Text>
          <Text style={styles.statusDate}>
            Passée le {formatDate(commande.created_at)}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛒 Articles commandés</Text>

          {items.length === 0 ? (
            <Text style={styles.emptyItemsText}>Aucun article trouvé</Text>
          ) : (
            items.map((item) => {
              // ✅ Récupération de l'image depuis la jointure
              const image = item.produits?.image;
              const nom = item.produits?.nom || `Produit #${item.produit_id}`;
              const isUrl = image?.startsWith('http');

              return (
                <View key={item.id} style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    {/* ✅ CORRECTION IMAGE/EMOJI */}
                    <View style={{ width: 40, height: 40, borderRadius: 20, marginRight: 10, backgroundColor: '#F9F6F0', justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
                      {isUrl ? (
                        <Image source={{ uri: image }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      ) : (
                        <Text style={{ fontSize: 20 }}>{image || '📦'}</Text>
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemName} numberOfLines={2}>{nom}</Text>
                      <Text style={styles.itemQty}>Quantité : {item.quantite}</Text>
                    </View>
                  </View>
                  <Text style={styles.itemPrice}>
                    {(parsePrice(item.prix_unitaire) * item.quantite).toLocaleString()} FCFA
                  </Text>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Livraison</Text>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Adresse</Text>
            <Text style={styles.infoValue}>{commande.adresse}</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Téléphone</Text>
            <TouchableOpacity onPress={() => handleCall(commande.telephone)}>
              <Text style={[styles.infoValue, styles.infoValueLink]}>
                📞 {commande.telephone}
              </Text>
            </TouchableOpacity>
          </View>

          {commande.mode_paiement && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Paiement</Text>
              <Text style={styles.infoValue}>
                💳 {commande.mode_paiement}
              </Text>
            </View>
          )}

          {commande.instructions && commande.instructions.trim() !== '' && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Repère</Text>
              <Text style={styles.infoValue}>📝 {commande.instructions}</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Récapitulatif</Text>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Sous-total</Text>
            <Text style={styles.totalValue}>
              {sousTotal.toLocaleString()} FCFA
            </Text>
          </View>

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Livraison</Text>
            <Text style={styles.totalValue}>
              {((commande.total || 0) - sousTotal).toLocaleString()} FCFA
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.grandTotalLabel}>Total</Text>
            <Text style={styles.grandTotalValue}>
              {commande.total?.toLocaleString()} FCFA
            </Text>
          </View>
        </View>

        <View style={styles.actionsContainer}>
          {commande.status !== 'livré' && commande.status !== 'annulé' && (
            <TouchableOpacity style={styles.suivreBtn} onPress={handleSuivre}>
              <Text style={styles.suivreBtnText}>
                🛵 Suivre en temps réel
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.supportBtn}
            onPress={handleRecontacter}
          >
            <Text style={styles.supportBtnText}>
              💬 Contacter le support
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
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

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },
  emptyText: { fontSize: 16, color: '#999' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  statusCard: {
    borderRadius: 15, padding: 20, alignItems: 'center', marginBottom: 15,
  },
  statusIcon: { fontSize: 45, marginBottom: 8 },
  statusLabel: { fontSize: 20, fontWeight: 'bold', marginBottom: 5 },
  statusDate: { fontSize: 12, color: '#666', textAlign: 'center' },

  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },

  itemRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  itemLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemQty: {
    fontSize: 12, color: '#666', marginTop: 2,
  },
  itemName: { fontSize: 14, color: '#333', fontWeight: '500' },
  itemPrice: { fontSize: 14, fontWeight: '600', color: '#2E7D32', marginLeft: 10 },
  emptyItemsText: { textAlign: 'center', color: '#999', paddingVertical: 15 },

  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  infoLabel: { fontSize: 14, color: '#666', flex: 1 },
  infoValue: {
    fontSize: 14, fontWeight: '500', color: '#333',
    textAlign: 'right', marginLeft: 10, flex: 1,
  },
  infoValueLink: { color: '#2196F3', textDecorationLine: 'underline' },

  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5,
  },
  totalLabel: { fontSize: 14, color: '#666' },
  totalValue: { fontSize: 14, color: '#333', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 8 },
  grandTotalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  grandTotalValue: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },

  actionsContainer: { marginTop: 5 },
  suivreBtn: {
    backgroundColor: '#2E7D32', padding: 15, borderRadius: 12,
    alignItems: 'center', marginBottom: 10,
  },
  suivreBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  supportBtn: {
    backgroundColor: 'white', padding: 15, borderRadius: 12,
    alignItems: 'center', borderWidth: 2, borderColor: '#FF8C42',
  },
  supportBtnText: { color: '#FF8C42', fontSize: 16, fontWeight: 'bold' },
});