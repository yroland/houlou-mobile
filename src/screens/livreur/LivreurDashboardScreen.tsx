import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLivreur } from '../../context/LivreurContext';
import { useAuth } from '../../context/AuthContext'; // ✅ Import ajouté pour la déconnexion
import { useToast } from '../../components/Toast';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';
// ✅ On importe les deux fonctions
import { isModeCoursier, isModeEntrepot } from '../../utils/config';

export default function LivreurDashboardScreen({ navigation }: any) {
  const {
    livreur, loading, stats, availableOrders,
    reloadLivreur, toggleStatus, rechargerSolde,
  } = useLivreur();
  const { signOut } = useAuth(); // ✅ Récupération de la fonction de déconnexion
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [recharging, setRecharging] = useState(false);

  // ============ REFRESH ============
  const onRefresh = async () => {
    setRefreshing(true);
    await reloadLivreur();
    setRefreshing(false);
  };

  // ============ TOGGLE STATUS ============
  const handleToggleStatus = async () => {
    if (!livreur) return;
    lightHaptic();
    await toggleStatus();
    showToast(
      livreur.is_online ? '🔴 Vous êtes hors ligne' : '🟢 Vous êtes en ligne',
      livreur.is_online ? 'info' : 'success'
    );
  };

  // ============ RECHARGER (MOCK) ============
  const handleRecharger = () => {
    if (!livreur) return;
    lightHaptic();
    Alert.alert(
      '💰 Recharger mon compte',
      'Choisissez un montant (mode démo)',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: '2 000 FCFA',
          onPress: async () => {
            setRecharging(true);
            const ok = await rechargerSolde(2000);
            setRecharging(false);
            if (ok) showToast('+2 000 FCFA ajoutés !', 'success');
            else showToast('Erreur', 'error');
          },
        },
        {
          text: '5 000 FCFA',
          onPress: async () => {
            setRecharging(true);
            const ok = await rechargerSolde(5000);
            setRecharging(false);
            if (ok) showToast('+5 000 FCFA ajoutés !', 'success');
            else showToast('Erreur', 'error');
          },
        },
        {
          text: '10 000 FCFA',
          onPress: async () => {
            setRecharging(true);
            const ok = await rechargerSolde(10000);
            setRecharging(false);
            if (ok) showToast('+10 000 FCFA ajoutés !', 'success');
            else showToast('Erreur', 'error');
          },
        },
      ]
    );
  };

  // ============ DÉCONNEXION ============
  const handleLogout = () => {
    lightHaptic();
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Se déconnecter', 
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut(); // ✅ Appel à la vraie fonction
              showToast('Déconnecté avec succès', 'info');
              navigation.reset({
                index: 0,
                routes: [{ name: 'Login' }], // ✅ Redirection forcée vers le login
              });
            } catch (error) {
              showToast('Erreur lors de la déconnexion', 'error');
            }
          }
        },
      ]
    );
  };

 
  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.titre}>🛵 HOULOU Livreur</Text>
          <View style={{ width: 80 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement du profil...</Text>
        </View>
      </View>
    );
  }

  // ============ PAS DE PROFIL ============
  if (!livreur) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.titre}>🛵 HOULOU Livreur</Text>
          <View style={{ width: 80 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Profil livreur introuvable</Text>
          <Text style={styles.emptyText}>
            Votre profil n'existe pas encore.{'\n'}
            Contactez le support HOULOU.
          </Text>
          <AnimatedPressable onPress={reloadLivreur} style={styles.reloadBtn}>
            <Text style={styles.reloadBtnText}>🔄 Réessayer</Text>
          </AnimatedPressable>
        </View>
      </View>
    );
  }

  const soldeInsuffisant = livreur.solde < livreur.solde_minimum;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.titre}>🛵 HOULOU Livreur</Text>
          <Text style={styles.headerSubtitle}>Bonjour, {livreur.nom}</Text>
        </View>
        <AnimatedPressable
          onPress={handleToggleStatus}
          style={[
            styles.statusButton,
            livreur.is_online ? styles.statusOnline : styles.statusOffline,
          ]}
        >
          <Text style={styles.statusText}>
            {livreur.is_online ? '🟢 En ligne' : '🔴 Hors ligne'}
          </Text>
        </AnimatedPressable>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* SOLDE */}
        <View style={[
          styles.soldeCard,
          soldeInsuffisant && styles.soldeCardWarning,
        ]}>
          <View style={styles.soldeHeader}>
            <Text style={styles.soldeLabel}>💰 Mon solde</Text>
            <Text style={styles.soldeTaux}>Commission: {livreur.taux_commission}%</Text>
          </View>
          <Text style={styles.soldeAmount}>
            {livreur.solde.toLocaleString()} FCFA
          </Text>
          {soldeInsuffisant && (
            <View style={styles.soldeWarning}>
              <Text style={styles.soldeWarningText}>
                ⚠️ Solde insuffisant (minimum {livreur.solde_minimum} FCFA)
              </Text>
              <Text style={styles.soldeWarningSub}>
                Rechargez pour accepter des courses
              </Text>
            </View>
          )}
          <AnimatedPressable
            onPress={handleRecharger}
            style={styles.rechargeBtn}
            disabled={recharging}
          >
            {recharging ? (
              <ActivityIndicator color="#2E7D32" size="small" />
            ) : (
              <Text style={styles.rechargeBtnText}>➕ Recharger mon compte</Text>
            )}
          </AnimatedPressable>
        </View>

        {/* ✅ MES GAINS */}
        <View style={styles.gainsCard}>
          <View style={styles.gainsHeader}>
            <Text style={styles.gainsLabel}>💵 Mes gains totaux</Text>
            <Text style={styles.gainsCount}>
              {livreur.total_livraisons || 0} livraison{(livreur.total_livraisons || 0) > 1 ? 's' : ''}
            </Text>
          </View>
          <Text style={styles.gainsAmount}>
            {(livreur.total_gains || 0).toLocaleString()} FCFA
          </Text>
          <View style={styles.gainsDivider} />
          <View style={styles.gainsRow}>
            <View style={styles.gainsCol}>
              <Text style={styles.gainsColValue}>{livreur.total_livraisons || 0}</Text>
              <Text style={styles.gainsColLabel}>Livraisons</Text>
            </View>
            <View style={styles.gainsCol}>
              <Text style={styles.gainsColValue}>{livreur.points || 0}</Text>
              <Text style={styles.gainsColLabel}>Points</Text>
            </View>
            <View style={styles.gainsCol}>
              <Text style={styles.gainsColValue}>⭐ {livreur.note_moyenne || '5.0'}</Text>
              <Text style={styles.gainsColLabel}>Note</Text>
            </View>
          </View>
        </View>

                {/* STATS */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{availableOrders.length}</Text>
            <Text style={styles.statLabel}>
              {isModeEntrepot() ? 'Colis dispo' : 'Courses dispo'}
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{livreur.total_livraisons}</Text>
            <Text style={styles.statLabel}>Livraisons</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{livreur.points}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </View>
        </View>

        {/* COURSE EN COURS */}
        {stats.currentOrder ? (
          <View style={styles.currentOrderCard}>
            <View style={styles.currentOrderHeader}>
              <Text style={styles.sectionTitle}>🛵 Course en cours</Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>EN COURS</Text>
              </View>
            </View>
            <Text style={styles.orderRef}>
              N° {stats.currentOrder.reference || stats.currentOrder.id}
            </Text>
            <Text style={styles.orderAddress}>
              📍 {stats.currentOrder.adresse}
            </Text>
            <Text style={styles.orderReward}>
              💰 {stats.currentOrder.reward?.toLocaleString()} FCFA
            </Text>

            {/* ✅ BOUTON VERS LivreurTracking (carte GPS) */}
            <AnimatedPressable
              onPress={() => {
                lightHaptic();
                navigation.navigate('LivreurTracking', {
                  orderId: stats.currentOrder?.id,
                });
              }}
              style={styles.trackingBtn}
            >
              <Text style={styles.trackingBtnText}>
                🗺️ Voir l'itinéraire GPS
              </Text>
            </AnimatedPressable>
          </View>
        ) : (
          <View style={styles.currentOrderCard}>
            <Text style={styles.sectionTitle}>🛵 Aucune course en cours</Text>
            <Text style={styles.orderAddress}>
              {livreur.is_online
                ? soldeInsuffisant
                  ? '⚠️ Rechargez votre compte pour accepter des courses'
                  : 'Des courses arrivent, restez connecté !'
                : 'Passez en ligne pour recevoir des courses'}
            </Text>
          </View>
        )}

        {/* ACTIONS */}
        <View style={styles.actionsGrid}>
          <AnimatedPressable
            onPress={() => {
              lightHaptic();
              if (!livreur.is_online) {
                showToast('Passez en ligne pour voir les courses', 'info');
                return;
              }
              if (soldeInsuffisant) {
                showToast('Rechargez votre compte', 'error');
                return;
              }
              navigation.navigate('LivreurOrders');
            }}
            style={[
              styles.actionCard,
              (!livreur.is_online || soldeInsuffisant) && styles.actionCardDisabled,
            ]}
          >
                        <Text style={styles.actionIcon}>📋</Text>
            <Text style={styles.actionLabel}>
              {isModeEntrepot() ? 'Colis en entrepôt' : 'Courses dispo'}
            </Text>
            {availableOrders.length > 0 && livreur.is_online && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{availableOrders.length}</Text>
              </View>
            )}
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => {
              lightHaptic();
              navigation.navigate('LivreurHistory');
            }}
            style={styles.actionCard}
          >
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionLabel}>Historique & gains</Text>
          </AnimatedPressable>
        </View>
        
        {/* PROFIL */}
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <Text style={styles.sectionTitle}>👤 Mon profil</Text>
            <TouchableOpacity
              onPress={() => {
                lightHaptic();
                navigation.navigate('LivreurProfile');
              }}
            >
              <Text style={styles.editProfileLink}>✏️ Modifier</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Véhicule</Text>
            <Text style={styles.profileValue}>
              {livreur.type_vehicule} {livreur.couleur_vehicule && `• ${livreur.couleur_vehicule}`}
            </Text>
          </View>
          {livreur.matricule && (
            <View style={styles.profileRow}>
              <Text style={styles.profileLabel}>Matricule</Text>
              <Text style={styles.profileValue}>{livreur.matricule}</Text>
            </View>
          )}
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Téléphone</Text>
            <Text style={styles.profileValue}>{livreur.telephone}</Text>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Statut</Text>
            <Text style={[
              styles.profileValue,
              livreur.status === 'actif' && { color: '#2E7D32' },
              livreur.status === 'en_attente_validation' && { color: '#FF8C42' },
            ]}>
              {livreur.status === 'actif' ? '✅ Actif' :
               livreur.status === 'en_attente_validation' ? '⏳ En attente validation' :
               livreur.status}
            </Text>
          </View>
        </View>

        {/* WARNING */}
        {livreur.status === 'en_attente_validation' && (
          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>⏳ Validation en attente</Text>
            <Text style={styles.warningText}>
              Votre compte sera validé sous 24h par notre équipe.
              Vous pourrez ensuite commencer à livrer.
            </Text>
          </View>
        )}

        {/* BOUTON DÉCONNEXION (CORRIGÉ) */}
        <AnimatedPressable
          onPress={handleLogout} // ✅ Appel de la nouvelle fonction
          style={styles.logoutBtn}
        >
          <Text style={styles.logoutBtnText}>🚪 Se déconnecter</Text>
        </AnimatedPressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerLeft: { flex: 1 },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  headerSubtitle: {
    fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 3,
  },
  statusButton: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  statusOnline: { backgroundColor: '#4CAF50' },
  statusOffline: { backgroundColor: '#f44336' },
  statusText: { color: 'white', fontSize: 13, fontWeight: 'bold' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 15, color: '#666' },

  emptyContainer: {
    flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30,
  },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: {
    fontSize: 20, fontWeight: 'bold', color: '#333',
    marginBottom: 10, textAlign: 'center',
  },
  emptyText: {
    fontSize: 14, color: '#999', textAlign: 'center',
    marginBottom: 25, lineHeight: 20,
  },
  reloadBtn: {
    backgroundColor: '#2E7D32', paddingHorizontal: 30,
    paddingVertical: 14, borderRadius: 25,
  },
  reloadBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },

  scrollContent: { padding: 15 },

  // SOLDE
  soldeCard: {
    backgroundColor: '#2E7D32',
    borderRadius: 20, padding: 20, marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2, shadowRadius: 8, elevation: 5,
  },
  soldeCardWarning: { backgroundColor: '#C62828' },
  soldeHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  soldeLabel: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '600' },
  soldeTaux: { fontSize: 11, color: 'rgba(255,255,255,0.75)' },
  soldeAmount: {
    fontSize: 36, fontWeight: 'bold', color: 'white', marginBottom: 15,
  },
  soldeWarning: {
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10, padding: 12, marginBottom: 12,
  },
  soldeWarningText: {
    fontSize: 13, color: 'white', fontWeight: 'bold', marginBottom: 3,
  },
  soldeWarningSub: { fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  rechargeBtn: {
    backgroundColor: 'white', paddingVertical: 12,
    borderRadius: 10, alignItems: 'center', minHeight: 44,
    justifyContent: 'center',
  },
  rechargeBtnText: { color: '#2E7D32', fontSize: 14, fontWeight: 'bold' },

  // GAINS
  gainsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#2E7D32',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  gainsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  gainsLabel: { fontSize: 14, color: '#666', fontWeight: '600' },
  gainsCount: { fontSize: 12, color: '#2E7D32', fontWeight: '600' },
  gainsAmount: {
    fontSize: 32, fontWeight: 'bold', color: '#2E7D32', marginBottom: 15,
  },
  gainsDivider: { height: 1, backgroundColor: '#F0F0F0', marginBottom: 15 },
  gainsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  gainsCol: { alignItems: 'center', flex: 1 },
  gainsColValue: {
    fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 4,
  },
  gainsColLabel: { fontSize: 11, color: '#999', textAlign: 'center' },

  // STATS
  statsGrid: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15,
  },
  statCard: {
    backgroundColor: 'white', borderRadius: 12, padding: 12,
    flex: 1, marginHorizontal: 4, alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
  statLabel: { fontSize: 11, color: '#666', marginTop: 4, textAlign: 'center' },

  // CURRENT ORDER
  currentOrderCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  currentOrderHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  activeBadge: {
    backgroundColor: '#FFF3E0', paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 10,
  },
  activeBadgeText: { fontSize: 10, color: '#E65100', fontWeight: 'bold' },
  orderRef: { fontSize: 13, color: '#FF8C42', fontWeight: '600', marginBottom: 8 },
  orderAddress: { fontSize: 13, color: '#666', marginBottom: 4 },
  orderReward: { fontSize: 15, color: '#2E7D32', fontWeight: 'bold', marginTop: 4 },
  trackingBtn: {
  backgroundColor: '#2196F3', padding: 14,
  borderRadius: 12, alignItems: 'center', marginTop: 12,
},
trackingBtnText: { color: 'white', fontWeight: 'bold', fontSize: 15 },

  // ACTIONS
  actionsGrid: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15,
  },
  actionCard: {
    backgroundColor: 'white', borderRadius: 12, padding: 15,
    flex: 1, marginHorizontal: 4, alignItems: 'center',
    borderWidth: 1, borderColor: '#E8F5E9', position: 'relative',
  },
    logoutBtn: {
    backgroundColor: '#FFEBEE',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FFCDD2',
  },
  logoutBtnText: {
    color: '#C62828',
    fontSize: 15,
    fontWeight: 'bold',
  },
  actionCardDisabled: { opacity: 0.5 },
  actionIcon: { fontSize: 28, marginBottom: 6 },
  actionLabel: { fontSize: 12, color: '#333', fontWeight: '600' },
  badge: {
    position: 'absolute', top: -5, right: -5,
    backgroundColor: '#FF8C42', borderRadius: 10,
    minWidth: 20, height: 20, justifyContent: 'center',
    alignItems: 'center', paddingHorizontal: 5,
  },
  badgeText: { color: 'white', fontSize: 10, fontWeight: 'bold' },

  // PROFIL
  profileCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  profileHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 5,
  },
  editProfileLink: { fontSize: 13, color: '#2196F3', fontWeight: 'bold' },
  profileRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  profileLabel: { fontSize: 13, color: '#666' },
  profileValue: { fontSize: 13, color: '#333', fontWeight: '600' },

  // WARNING
  warningCard: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 15,
    borderLeftWidth: 4, borderLeftColor: '#FF8C42',
  },
  warningTitle: {
    fontSize: 14, fontWeight: 'bold', color: '#E65100', marginBottom: 6,
  },
  warningText: { fontSize: 12, color: '#BF360C', lineHeight: 18 },
});