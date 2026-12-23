import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { useAuth } from '../../context/AuthContext';

type Commande = {
  id: number;
  adresse: string;
  telephone: string;
  total: number;
  status: string;
  created_at: string;
};

type Filtre = 'semaine' | 'mois' | 'tous';

export default function HistoriqueScreen({ navigation }: any) {
  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filtre, setFiltre] = useState<Filtre>('tous');
  const { user: authUser } = useAuth();
  const insets = useSafeAreaInsets();

  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  const fetchHistorique = useCallback(async () => {
    try {
      setLoading(true);
      console.log("🔍 Récupération de l'historique...");

      const data = await supabaseFetch(
        `commandes?select=id,adresse,telephone,total,status,created_at&user_id=eq.${userId}&status=in.(livré,annulé)&order=created_at.desc`
      );

      console.log("✅ Historique récupéré:", data?.length || 0);
      setCommandes(data || []);
    } catch (err: any) {
      console.error("❌ Erreur historique:", err.message);
      setCommandes([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchHistorique();
  }, [fetchHistorique]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchHistorique();
    setRefreshing(false);
  }, [fetchHistorique]);

  // ============ FILTRAGE PAR DATE ============
  const commandesFiltrees = commandes.filter((c) => {
    const date = new Date(c.created_at);
    const now = new Date();

    if (filtre === 'semaine') {
      const ilYa7Jours = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return date >= ilYa7Jours;
    }

    if (filtre === 'mois') {
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    }

    return true; // 'tous'
  });

  const getStatusColor = (status: string) => {
    if (status === 'livré') return '#2E7D32';
    if (status === 'annulé') return '#f44336';
    return '#999';
  };

  const getStatusLabel = (status: string) => {
    if (status === 'livré') return '✅ Livré';
    if (status === 'annulé') return '❌ Annulé';
    return status;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getTotalSpent = () => {
    return commandesFiltrees
      .filter((c) => c.status === 'livré')
      .reduce((sum, c) => sum + (c.total || 0), 0);
  };

  if (loading && commandes.length === 0) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Historique</Text>
          <View style={{ width: 28 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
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
        <Text style={styles.titre}>Historique</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{commandesFiltrees.length}</Text>
        </View>
      </View>

      {/* FILTRES */}
      <View style={styles.filtresContainer}>
        {([
          { key: 'semaine', label: '📅 Cette semaine' },
          { key: 'mois', label: '🗓️ Ce mois' },
          { key: 'tous', label: '📜 Tous' },
        ] as { key: Filtre; label: string }[]).map((item) => (
          <TouchableOpacity
            key={item.key}
            style={[
              styles.filtreBtn,
              filtre === item.key && styles.filtreBtnActive,
            ]}
            onPress={() => setFiltre(item.key)}
          >
            <Text
              style={[
                styles.filtreBtnText,
                filtre === item.key && styles.filtreBtnTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={[
          commandesFiltrees.length === 0 ? styles.emptyContainer : styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {commandesFiltrees.length === 0 ? (
          <View style={styles.emptyInner}>
            <Text style={styles.emptyEmoji}>🕐</Text>
            <Text style={styles.emptyTitle}>Aucune commande</Text>
            <Text style={styles.emptyText}>
              {filtre === 'tous'
                ? 'Vos commandes terminées apparaîtront ici'
                : `Aucune commande ${filtre === 'semaine' ? 'cette semaine' : 'ce mois'}`}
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
            {/* RÉSUMÉ DES DÉPENSES */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>{commandesFiltrees.length}</Text>
                <Text style={styles.summaryLabel}>Commandes</Text>
              </View>
              <View style={styles.summaryDivider} />
              <View style={styles.summaryItem}>
                <Text style={styles.summaryNumber}>
                  {getTotalSpent().toLocaleString()}
                </Text>
                <Text style={styles.summaryLabel}>FCFA dépensés</Text>
              </View>
            </View>

            {/* LISTE */}
            {commandesFiltrees.map((commande) => (
              <View key={commande.id} style={styles.commandeCard}>
                <View style={styles.commandeHeader}>
                  <Text style={styles.commandeNumero}>Commande N° {commande.id}</Text>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: getStatusColor(commande.status) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { color: getStatusColor(commande.status) },
                      ]}
                    >
                      {getStatusLabel(commande.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.commandeDetails}>
                  <Text style={styles.commandeLabel}>📍 {commande.adresse}</Text>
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
              </View>
            ))}
          </>
        )}
      </ScrollView>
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
  backButton: { fontSize: 28, color: 'white', fontWeight: '500' },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  badgeContainer: {
    backgroundColor: '#FF8C42',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeCount: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  // ✅ Filtres
  filtresContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 12,
    gap: 8,
  },
  filtreBtn: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 20,
    backgroundColor: 'white',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filtreBtnActive: {
    backgroundColor: '#2E7D32',
    borderColor: '#2E7D32',
  },
  filtreBtnText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '600',
  },
  filtreBtnTextActive: {
    color: 'white',
  },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },

  emptyContainer: { flexGrow: 1, justifyContent: 'center', padding: 30 },
  emptyInner: { alignItems: 'center' },
  emptyEmoji: { fontSize: 80, marginBottom: 20 },
  emptyTitle: { fontSize: 24, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: { fontSize: 16, color: '#999', textAlign: 'center', marginBottom: 30 },
  shoppingBtn: {
    backgroundColor: '#2E7D32',
    paddingHorizontal: 35,
    paddingVertical: 15,
    borderRadius: 30,
  },
  shoppingBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  scrollContent: { padding: 15 },

  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#2E7D32',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  summaryNumber: { fontSize: 24, fontWeight: 'bold', color: 'white' },
  summaryLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },

  commandeCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  commandeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  commandeNumero: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: { fontSize: 12, fontWeight: '600' },
  commandeDetails: { marginBottom: 10 },
  commandeLabel: { fontSize: 13, color: '#666', marginBottom: 3 },
  commandeDate: { fontSize: 12, color: '#999', marginTop: 5 },
  commandeFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  commandeTotal: { fontSize: 14, color: '#666' },
  commandeMontant: { fontSize: 18, fontWeight: 'bold', color: '#2E7D32' },
});