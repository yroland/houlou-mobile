import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  ActivityIndicator, RefreshControl 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { CommandesListSkeleton } from '../../components/SkeletonLoader';
import { useAuth } from '../../context/AuthContext';

type Commande = {
  id: number;
  adresse: string;
  telephone: string;
  total: number;
  status: string;
  created_at: string;
};

export default function CommandesScreen({ navigation }: any) {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user: authUser } = useAuth();
  const insets = useSafeAreaInsets();

  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  const fetchCommandes = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 Récupération des commandes...");

      // ✅ On ne récupère que les commandes NON livrées
const data = await supabaseFetch(
  `commandes?select=id,adresse,telephone,total,status,created_at&user_id=eq.${userId}&status=neq.livré&order=created_at.desc`
);

      console.log("✅ Commandes récupérées:", data?.length || 0);
      setCommandes(data || []);
    } catch (err: any) {
      console.error("❌ Erreur commandes:", err.message);
      setCommandes([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchCommandes();
  }, [fetchCommandes]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchCommandes();
    setRefreshing(false);
  }, [fetchCommandes]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'en_attente': return '#FF8C42';
      case 'en_cours': return '#2196F3';
      case 'livré': return '#2E7D32';
      case 'annulé': return '#f44336';
      default: return '#999';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'en_attente': return '⏳ En attente';
      case 'en_cours': return '🛵 En cours';
      case 'livré': return '✅ Livré';
      case 'annulé': return '❌ Annulé';
      default: return status;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

 if (loading && commandes.length === 0) {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mes commandes</Text>
        <View style={styles.badgeContainer}>
          <ActivityIndicator size="small" color="white" />
        </View>
      </View>
      <CommandesListSkeleton count={3} />
    </View>
  );
}

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mes commandes</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{commandes.length}</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={
          commandes.length === 0
            ? styles.emptyContainer
            : [styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 20) + 20 }]
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {commandes.length === 0 ? (
          <View style={styles.emptyInner}>
            <Text style={styles.emptyEmoji}>📦</Text>
            <Text style={styles.emptyTitle}>Aucune commande</Text>
            <Text style={styles.emptyText}>
              Vous n'avez pas encore passé de commande
            </Text>
            <TouchableOpacity 
              style={styles.shoppingBtn}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.shoppingBtnText}>Faire mes courses</Text>
            </TouchableOpacity>
          </View>
        ) : (
          commandes.map((commande) => (
            // ✅ TouchableOpacity pour ouvrir le détail
            <TouchableOpacity
              key={commande.id}
              style={styles.commandeCard}
              activeOpacity={0.7}
              onPress={() =>
                navigation.navigate('CommandeDetail', { commandeId: commande.id })
              }
            >
              <View style={styles.commandeHeader}>
                <Text style={styles.commandeNumero}>
                  Commande N° {commande.id}
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(commande.status) + '20' },
                  ]}
                >
                  <Text
                    style={[styles.statusText, { color: getStatusColor(commande.status) }]}
                  >
                    {getStatusLabel(commande.status)}
                  </Text>
                </View>
              </View>

              <View style={styles.commandeDetails}>
                <Text style={styles.commandeLabel} numberOfLines={1}>
                  📍 {commande.adresse}
                </Text>
                <Text style={styles.commandeLabel}>
                  📞 {commande.telephone}
                </Text>
                <Text style={styles.commandeDate}>
                  🕐 {formatDate(commande.created_at)}
                </Text>
              </View>

              <View style={styles.commandeFooter}>
                <Text style={styles.commandeTotal}>Total</Text>
                <Text style={styles.commandeMontant}>
                  {commande.total?.toLocaleString()} FCFA
                </Text>
              </View>

              {/* ✅ Petit hint visuel pour dire que c'est cliquable */}
              <View style={styles.tapHint}>
                <Text style={styles.tapHintText}>Voir le détail →</Text>
              </View>
            </TouchableOpacity>
          ))
        )}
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
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  badgeContainer: {
    backgroundColor: '#FF8C42', borderRadius: 20, paddingHorizontal: 10,
    paddingVertical: 4, minWidth: 40, alignItems: 'center',
  },
  badgeCount: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },

  emptyContainer: { flexGrow: 1, justifyContent: 'center', padding: 30 },
  emptyInner: { alignItems: 'center' },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: { fontSize: 16, color: '#999', textAlign: 'center', marginBottom: 30 },
  shoppingBtn: {
    backgroundColor: '#2E7D32', paddingHorizontal: 35,
    paddingVertical: 15, borderRadius: 30,
  },
  shoppingBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  scrollContent: { padding: 15 },
  commandeCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  commandeHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  commandeNumero: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { fontSize: 12, fontWeight: '600' },
  commandeDetails: { marginBottom: 10 },
  commandeLabel: { fontSize: 13, color: '#666', marginBottom: 3 },
  commandeDate: { fontSize: 12, color: '#999', marginTop: 5 },
  commandeFooter: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingTop: 10,
    borderTopWidth: 1, borderTopColor: '#F0F0F0',
  },
  commandeTotal: { fontSize: 14, color: '#666' },
  commandeMontant: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },

  // ✅ HINT CTA
  tapHint: {
    marginTop: 10,
    alignItems: 'flex-end',
  },
  tapHintText: {
    fontSize: 12,
    color: '#FF8C42',
    fontWeight: '600',
  },
});