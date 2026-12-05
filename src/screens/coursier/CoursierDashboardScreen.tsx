import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
  BackHandler, ToastAndroid, Platform, Alert, Image // ✅ Image ajoutée
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import { useCoursier } from '../../context/CoursierContext';
import { useAuth } from '../../context/AuthContext'; // ✅ Import useAuth
import { useToast } from '../../components/Toast';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

export default function CoursierDashboardScreen({ navigation }: any) {
  const {
    coursier, loading, stats, availableCourses,
    myCourses, pendingLivreur, reloadCoursier, toggleStatus,
  } = useCoursier();
  const { signOut } = useAuth(); // ✅ Récupération de la fonction de déconnexion
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  // ✅ GESTION DU BOUTON RETOUR (Seulement quand on est sur le Dashboard)
  useFocusEffect(
    useCallback(() => {
      let backPressed = false;

      const backAction = () => {
        if (backPressed) {
          BackHandler.exitApp();
          return true;
        }

        backPressed = true;
        
        if (Platform.OS === 'android') {
          ToastAndroid.show("Appuyez à nouveau pour quitter l'application", ToastAndroid.SHORT);
        } else {
          Alert.alert("Quitter", "Appuyez à nouveau pour quitter l'application");
        }

        setTimeout(() => {
          backPressed = false;
        }, 2000);

        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );

      return () => backHandler.remove();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadCoursier();
    setRefreshing(false);
  };

  const handleToggleStatus = async () => {
    if (!coursier) return;
    lightHaptic();
    await toggleStatus();
    showToast(
      coursier.is_online ? '🔴 Vous êtes hors ligne' : '🟢 Vous êtes en ligne',
      coursier.is_online ? 'info' : 'success'
    );
  };

  // ✅ FONCTION DE DÉCONNEXION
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
              await signOut();
            } catch (error) {
              showToast('Erreur lors de la déconnexion', 'error');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.titre}>🏃 HOULOU Coursier</Text>
          <View style={{ width: 100 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement du profil...</Text>
        </View>
      </View>
    );
  }

  if (!coursier) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <Text style={styles.titre}>🏃 HOULOU Coursier</Text>
          <View style={{ width: 100 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Profil coursier introuvable</Text>
          <Text style={styles.emptyText}>
            Votre profil n'existe pas encore.{'\n'}
            Contactez le support HOULOU.
          </Text>
          <AnimatedPressable onPress={reloadCoursier} style={styles.reloadBtn}>
            <Text style={styles.reloadBtnText}>🔄 Réessayer</Text>
          </AnimatedPressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER avec Photo */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <View style={styles.headerLeft}>
          <View style={styles.userInfoRow}>
            {coursier.photo ? (
              <Image source={{ uri: coursier.photo }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarEmoji}>👤</Text>
              </View>
            )}
            <View>
              <Text style={styles.titre}>🏃 HOULOU Coursier</Text>
              <Text style={styles.headerSubtitle}>Bonjour, {coursier.nom}</Text>
            </View>
          </View>
        </View>
        <AnimatedPressable
          onPress={handleToggleStatus}
          style={[
            styles.statusButton,
            coursier.is_online ? styles.statusOnline : styles.statusOffline,
          ]}
        >
          <Text style={styles.statusText}>
            {coursier.is_online ? '🟢 En ligne' : '🔴 Hors ligne'}
          </Text>
        </AnimatedPressable>
      </View>

      <ScrollView
        style={styles.scrollContent}
        // ✅ Marge en bas pour ne pas cacher le contenu derrière le bouton fixe
        contentContainerStyle={{ paddingBottom: 100 }} 
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* STATS */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.coursesDisponibles}</Text>
            <Text style={styles.statLabel}>Dispo</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.coursesEnCours}</Text>
            <Text style={styles.statLabel}>En cours</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#FF8C42' }]}>
              {stats.pendingLivreur}
            </Text>
            <Text style={styles.statLabel}>Attente</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{stats.totalCourses}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {/* COURSES EN COURS (scrollables) */}
        {myCourses.length > 0 && (
          <View style={styles.currentCard}>
            <View style={styles.currentHeader}>
              <Text style={styles.sectionTitle}>🛒 Mes courses en cours</Text>
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{myCourses.length}</Text>
              </View>
            </View>

            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 240 }}
            >
              {myCourses.map((course) => (
                <TouchableOpacity
                  key={course.id}
                  style={styles.courseRow}
                  onPress={() => {
                    lightHaptic();
                    navigation.navigate('CoursierCourseDetail', { courseId: course.id });
                  }}
                >
                  <View style={styles.courseRowLeft}>
                    <Text style={styles.courseRef}>
                      N° {course.reference || course.id}
                    </Text>
                    <Text style={styles.courseAddress} numberOfLines={1}>
                      📍 {course.adresse}
                    </Text>
                  </View>
                  <Text style={styles.courseArrow}>→</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* EN ATTENTE LIVREUR */}
        {pendingLivreur.length > 0 && (
          <View style={styles.pendingCard}>
            <View style={styles.currentHeader}>
              <Text style={styles.sectionTitle}>📦 En attente livreur</Text>
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingBadgeText}>{pendingLivreur.length}</Text>
              </View>
            </View>
            <Text style={styles.pendingHint}>
              Ces courses sont prêtes. Le livreur va bientôt les récupérer.
            </Text>

            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: 180 }}
            >
              {pendingLivreur.map((course) => (
                <View key={course.id} style={styles.courseRow}>
                  <View style={styles.courseRowLeft}>
                    <Text style={styles.courseRef}>
                      N° {course.reference || course.id}
                    </Text>
                    <Text style={styles.courseAddress} numberOfLines={1}>
                      📍 {course.adresse}
                    </Text>
                  </View>
                  <Text style={styles.pendingIcon}>⏳</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* AUCUNE COURSE */}
        {myCourses.length === 0 && pendingLivreur.length === 0 && (
          <View style={styles.currentCard}>
            <Text style={styles.sectionTitle}>🛒 Aucune course en cours</Text>
            <Text style={styles.emptyText}>
              {coursier.is_online
                ? 'Des courses arrivent, restez connecté !'
                : 'Passez en ligne pour recevoir des courses'}
            </Text>
          </View>
        )}

        {/* ACTIONS */}
        <View style={styles.actionsGrid}>
          <AnimatedPressable
            onPress={() => {
              lightHaptic();
              if (!coursier.is_online) {
                showToast('Passez en ligne pour voir les courses', 'info');
                return;
              }
              navigation.navigate('CoursierCourses');
            }}
            style={[
              styles.actionCard,
              !coursier.is_online && styles.actionCardDisabled,
            ]}
          >
            <Text style={styles.actionIcon}>📋</Text>
            <Text style={styles.actionLabel}>Courses dispo</Text>
            {stats.coursesDisponibles > 0 && coursier.is_online && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{stats.coursesDisponibles}</Text>
              </View>
            )}
          </AnimatedPressable>

          <AnimatedPressable
            onPress={() => {
              lightHaptic();
              navigation.navigate('CoursierHistory');
            }}
            style={styles.actionCard}
          >
            <Text style={styles.actionIcon}>📊</Text>
            <Text style={styles.actionLabel}>Historique</Text>
          </AnimatedPressable>
        </View>

        {/* PROFIL */}
        <View style={styles.profileCard}>
          <View style={styles.profileHeader}>
            <Text style={styles.sectionTitle}>👤 Mon profil</Text>
            <TouchableOpacity
              onPress={() => {
                lightHaptic();
                navigation.navigate('CoursierProfile');
              }}
            >
              <Text style={styles.editProfileLink}>✏️ Modifier</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Téléphone</Text>
            <Text style={styles.profileValue}>{coursier.telephone}</Text>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Quartier</Text>
            <Text style={styles.profileValue}>{coursier.quartier || '—'}</Text>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Zone préférée</Text>
            <Text style={styles.profileValue}>{coursier.zone_preferee || '—'}</Text>
          </View>
          <View style={styles.profileRow}>
            <Text style={styles.profileLabel}>Statut</Text>
            <Text style={[
              styles.profileValue,
              coursier.status === 'actif' && { color: '#2E7D32' },
              coursier.status === 'en_attente_validation' && { color: '#FF8C42' },
            ]}>
              {coursier.status === 'actif' ? '✅ Actif' :
               coursier.status === 'en_attente_validation' ? '⏳ En attente validation' :
               coursier.status}
            </Text>
          </View>
        </View>

        {coursier.status === 'en_attente_validation' && (
          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>⏳ Validation en attente</Text>
            <Text style={styles.warningText}>
              Votre compte sera validé sous 24h par notre équipe.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* ✅ BOUTON DÉCONNEXION FIXÉ EN BAS */}
      <View style={[
        styles.bottomBar, 
        { paddingBottom: Math.max(insets.bottom, 15) } 
      ]}>
        <TouchableOpacity
          style={styles.logoutBtn}
          onPress={handleLogout}
        >
          <Text style={styles.logoutBtnText}>🚪 Se déconnecter</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start',
    paddingHorizontal: 20, paddingBottom: 20,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  headerLeft: { flex: 1 },
  
  // ✅ Nouveaux styles pour le header avec photo
  userInfoRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 45, height: 45, borderRadius: 22.5, marginRight: 12, borderWidth: 2, borderColor: 'white' },
  avatarPlaceholder: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', marginRight: 12, borderWidth: 2, borderColor: 'white' },
  avatarEmoji: { fontSize: 22 },

  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  headerSubtitle: { fontSize: 13, color: 'rgba(255,255,255,0.85)', marginTop: 3 },
  statusButton: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  statusOnline: { backgroundColor: '#4CAF50' },
  statusOffline: { backgroundColor: '#f44336' },
  statusText: { color: 'white', fontSize: 13, fontWeight: 'bold' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 15, color: '#666' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 10, textAlign: 'center' },
  emptyText: { fontSize: 14, color: '#999', textAlign: 'center', marginBottom: 25, lineHeight: 20 },
  reloadBtn: { backgroundColor: '#2E7D32', paddingHorizontal: 30, paddingVertical: 14, borderRadius: 25 },
  reloadBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  scrollContent: { padding: 15 },
  statsGrid: {
    flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15,
  },
  statCard: {
    backgroundColor: 'white', borderRadius: 12, padding: 10,
    flex: 1, marginHorizontal: 3, alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  statNumber: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },
  statLabel: { fontSize: 10, color: '#666', marginTop: 4, textAlign: 'center' },
  currentCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  pendingCard: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 15, marginBottom: 15,
    borderWidth: 1, borderColor: '#FF8C42',
  },
  currentHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  activeBadge: {
    backgroundColor: '#2196F3', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  activeBadgeText: { fontSize: 12, color: 'white', fontWeight: 'bold' },
  pendingBadge: {
    backgroundColor: '#FF8C42', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10,
  },
  pendingBadgeText: { fontSize: 12, color: 'white', fontWeight: 'bold' },
  pendingHint: { fontSize: 12, color: '#E65100', marginBottom: 10, fontStyle: 'italic' },
  pendingIcon: { fontSize: 18, color: '#FF8C42' },
  courseRow: {
    flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  courseRowLeft: { flex: 1 },
  courseRef: { fontSize: 13, fontWeight: 'bold', color: '#2196F3', marginBottom: 4 },
  courseAddress: { fontSize: 12, color: '#666' },
  courseArrow: { fontSize: 18, color: '#FF8C42', fontWeight: 'bold' },
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  actionCard: {
    backgroundColor: 'white', borderRadius: 12, padding: 15,
    flex: 1, marginHorizontal: 4, alignItems: 'center',
    borderWidth: 1, borderColor: '#E3F2FD', position: 'relative',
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
  profileCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  profileHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5,
  },
  editProfileLink: { fontSize: 13, color: '#2196F3', fontWeight: 'bold' },
  profileRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  profileLabel: { fontSize: 13, color: '#666' },
  profileValue: { fontSize: 13, color: '#333', fontWeight: '600' },
  warningCard: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 15,
    borderLeftWidth: 4, borderLeftColor: '#FF8C42',
  },
  warningTitle: { fontSize: 14, fontWeight: 'bold', color: '#E65100', marginBottom: 6 },
  warningText: { fontSize: 12, color: '#BF360C', lineHeight: 18 },

  // ✅ Styles du bouton déconnexion fixe
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 15,
    paddingTop: 15,
    backgroundColor: '#F9F6F0',
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  logoutBtn: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#f44336',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  logoutBtnText: {
    color: '#f44336',
    fontSize: 15,
    fontWeight: 'bold',
  },
});