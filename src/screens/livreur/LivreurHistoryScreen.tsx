import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLivreur } from '../../context/LivreurContext';
import { lightHaptic } from '../../utils/haptics';

export default function LivreurHistoryScreen({ navigation }: any) {
  const { livreur, transactions, reloadTransactions } = useLivreur();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadTransactions();
    setRefreshing(false);
  };

  // ============ FILTRER LES ANCIENNES COMMISSIONS ============
  // On garde uniquement les nouvelles transactions (gain, recharge, bonus, malus)
  const filteredTransactions = transactions.filter(
    (t) => t.type !== 'commission'
  );

  // ============ CALCULS ============
  const totalGains = filteredTransactions
    .filter((t) => t.type === 'gain')
    .reduce((sum, t) => sum + t.montant, 0);

  const totalRecharges = filteredTransactions
    .filter((t) => t.type === 'recharge')
    .reduce((sum, t) => sum + t.montant, 0);

  const nbGains = filteredTransactions.filter((t) => t.type === 'gain').length;
  const nbRecharges = filteredTransactions.filter((t) => t.type === 'recharge').length;

  // ============ FORMAT ============
  const getTypeInfo = (type: string) => {
    switch (type) {
      case 'recharge':
        return { icon: '💰', color: '#2E7D32', label: 'Recharge' };
      case 'gain':
        return { icon: '🎉', color: '#2E7D32', label: 'Gain livraison' };
      case 'bonus':
        return { icon: '🎁', color: '#FF8C42', label: 'Bonus' };
      case 'malus':
        return { icon: '⚠️', color: '#C62828', label: 'Malus' };
      default:
        return { icon: '📊', color: '#666', label: type };
    }
  };

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ============ LOADING ============
  if (!livreur) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => {
            lightHaptic();
            navigation.goBack();
          }}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Historique & gains</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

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
        <Text style={styles.titre}>Historique & gains</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* RÉSUMÉ */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>💰 Mon solde actuel</Text>
          <Text style={styles.summaryAmount}>
            {livreur.solde.toLocaleString()} FCFA
          </Text>

          <View style={styles.summaryGrid}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemValue}>
                +{totalGains.toLocaleString()}
              </Text>
              <Text style={styles.summaryItemLabel}>
                FCFA gagnés
              </Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryItemValue}>
                {totalRecharges.toLocaleString()}
              </Text>
              <Text style={styles.summaryItemLabel}>
                FCFA rechargés
              </Text>
            </View>
          </View>
        </View>

        {/* STATS */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{nbGains}</Text>
            <Text style={styles.statLabel}>Livraisons</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{nbRecharges}</Text>
            <Text style={styles.statLabel}>Recharges</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{livreur.total_livraisons}</Text>
            <Text style={styles.statLabel}>Total courses</Text>
          </View>
        </View>

        {/* HISTORIQUE */}
        <Text style={styles.sectionTitle}>
          📋 Historique des transactions
        </Text>

        {filteredTransactions.length === 0 ? (
          <View style={styles.emptyTransactions}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyText}>
              Aucune transaction pour le moment
            </Text>
            <Text style={styles.emptySubText}>
              Acceptez une course pour voir apparaître vos gains ici
            </Text>
          </View>
        ) : (
          filteredTransactions.map((t) => {
            const info = getTypeInfo(t.type);
            const isDebit = t.montant < 0;
            return (
              <View key={t.id} style={styles.transactionCard}>
                <View style={[
                  styles.transactionIconContainer,
                  { backgroundColor: info.color + '15' },
                ]}>
                  <Text style={styles.transactionIcon}>{info.icon}</Text>
                </View>

                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionType}>{info.label}</Text>
                  <Text style={styles.transactionDesc} numberOfLines={2}>
                    {t.description || 'Sans description'}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {formatDate(t.created_at)}
                  </Text>
                </View>

                <View style={styles.transactionRight}>
                  <Text style={[
                    styles.transactionAmount,
                    { color: isDebit ? '#C62828' : '#2E7D32' },
                  ]}>
                    {isDebit ? '' : '+'}{t.montant.toLocaleString()}
                  </Text>
                  <Text style={styles.transactionBalance}>
                    → {t.solde_apres?.toLocaleString() || '—'} F
                  </Text>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 20 }} />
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
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 18, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },

  scrollContent: { padding: 15 },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // SUMMARY
  summaryCard: {
    backgroundColor: '#2E7D32',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
  },
  summaryTitle: {
    fontSize: 13, color: 'rgba(255,255,255,0.8)',
    marginBottom: 8, fontWeight: '600',
  },
  summaryAmount: {
    fontSize: 34, fontWeight: 'bold',
    color: 'white', marginBottom: 20,
  },
  summaryGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 12,
    padding: 12,
  },
  summaryItem: { flex: 1, alignItems: 'center' },
  summaryDivider: {
    width: 1, height: 30,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  summaryItemValue: {
    fontSize: 15, fontWeight: 'bold', color: 'white',
  },
  summaryItemLabel: {
    fontSize: 10, color: 'rgba(255,255,255,0.8)',
    marginTop: 3, textAlign: 'center',
  },

  // STATS
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1, backgroundColor: 'white',
    borderRadius: 12, padding: 12,
    marginHorizontal: 4, alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  statNumber: {
    fontSize: 20, fontWeight: 'bold', color: '#2E7D32',
  },
  statLabel: {
    fontSize: 11, color: '#666', marginTop: 4, textAlign: 'center',
  },

  // SECTION
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#333',
    marginBottom: 12,
  },

  // EMPTY TRANSACTIONS
  emptyTransactions: {
    backgroundColor: 'white',
    borderRadius: 15, padding: 30,
    alignItems: 'center',
  },
  emptyEmoji: { fontSize: 50, marginBottom: 10 },
  emptyText: {
    fontSize: 14, color: '#333',
    fontWeight: '600', textAlign: 'center', marginBottom: 6,
  },
  emptySubText: {
    fontSize: 12, color: '#999',
    textAlign: 'center', lineHeight: 16,
  },

  // TRANSACTION
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04, shadowRadius: 2, elevation: 1,
  },
  transactionIconContainer: {
    width: 44, height: 44, borderRadius: 22,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  transactionIcon: { fontSize: 20 },
  transactionInfo: { flex: 1, marginRight: 8 },
  transactionType: {
    fontSize: 14, fontWeight: 'bold', color: '#333',
    marginBottom: 2,
  },
  transactionDesc: {
    fontSize: 11, color: '#666',
    marginBottom: 3, lineHeight: 15,
  },
  transactionDate: {
    fontSize: 10, color: '#999',
  },
  transactionRight: { alignItems: 'flex-end' },
  transactionAmount: {
    fontSize: 15, fontWeight: 'bold', marginBottom: 2,
  },
  transactionBalance: {
    fontSize: 10, color: '#999',
  },
});