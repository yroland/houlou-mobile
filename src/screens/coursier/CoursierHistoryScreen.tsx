import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCoursier } from '../../context/CoursierContext';
import { supabaseFetch } from '../../context/SupabaseContext';
import { lightHaptic } from '../../utils/haptics';

export default function CoursierHistoryScreen({ navigation }: any) {
  const { coursier } = useCoursier();
  const insets = useSafeAreaInsets();
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ============ CHARGER L'HISTORIQUE ============
  const loadHistory = async () => {
    if (!coursier?.user_id) {
      setHistory([]);
      setLoading(false);
      return;
    }

    try {
      console.log('📊 Chargement historique coursier...');

      const data = await supabaseFetch(
        `commandes?select=*&coursier_id=eq.${coursier.user_id}&order=coursier_assigne_at.desc&limit=50`
      );

      setHistory(data || []);
      console.log('✅ Historique:', data?.length || 0, 'courses');
    } catch (err: any) {
      console.error('❌ Erreur historique:', err.message);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [coursier?.user_id]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  // ============ STATS ============
  const totalCourses = history.length;
  const coursesTerminees = history.filter(
    (c) => c.status === 'livré' || c.status === 'livré' || c.status === 'termine'
  ).length;
  const enCours = history.filter(
    (c) => c.status === 'confirmee' || c.status === 'en_cours'
  ).length;

  // ============ BADGE STATUT ============
  const getStatusBadge = (status: string) => {
    const map: any = {
      en_attente: { label: '⏳ En attente', color: '#FF8C42', bg: '#FFF3E0' },
      confirmee: { label: '✅ Confirmée', color: '#2196F3', bg: '#E3F2FD' },
      en_cours: { label: '🛒 En cours', color: '#FF8C42', bg: '#FFF3E0' },
      livre: { label: '📦 Livrée', color: '#2E7D32', bg: '#E8F5E9' },
      livré: { label: '📦 Livrée', color: '#2E7D32', bg: '#E8F5E9' },
      termine: { label: '✅ Terminée', color: '#2E7D32', bg: '#E8F5E9' },
      annulee: { label: '❌ Annulée', color: '#C62828', bg: '#FFEBEE' },
      annulé: { label: '❌ Annulée', color: '#C62828', bg: '#FFEBEE' },
    };
    return map[status] || { label: status, color: '#666', bg: '#F5F5F5' };
  };

  // ============ FORMAT DATE ============
  const formatDate = (iso: string) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Historique</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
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
        <Text style={styles.titre}>Mon historique</Text>
        <View style={styles.badgeHeader}>
          <Text style={styles.badgeHeaderText}>{totalCourses}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 20) + 20,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* STATS */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{totalCourses}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#2E7D32' }]}>
              {coursesTerminees}
            </Text>
            <Text style={styles.statLabel}>Terminées</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#FF8C42' }]}>
              {enCours}
            </Text>
            <Text style={styles.statLabel}>En cours</Text>
          </View>
        </View>

        {/* LISTE */}
        {history.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📭</Text>
            <Text style={styles.emptyTitle}>Aucune course</Text>
            <Text style={styles.emptyText}>
              Votre historique apparaîtra ici une fois que vous aurez
              effectué des courses.
            </Text>
          </View>
        ) : (
          <>
            <Text style={styles.subtitle}>
              {history.length} course{history.length > 1 ? 's' : ''}
            </Text>

            {history.map((course) => {
              const badge = getStatusBadge(course.status);
              return (
                <TouchableOpacity
                  key={course.id}
                  style={styles.courseCard}
                  onPress={() => {
                    lightHaptic();
                    navigation.navigate('CoursierCourseDetail', {
                      courseId: course.id,
                    });
                  }}
                  activeOpacity={0.7}
                >
                  <View style={styles.courseHeader}>
                    <Text style={styles.courseRef}>
                      N° {course.reference || course.id}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.statusBadgeText, { color: badge.color }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.courseAddressRow}>
                    <Text style={styles.courseAddressIcon}>📍</Text>
                    <Text style={styles.courseAddress} numberOfLines={2}>
                      {course.adresse}
                    </Text>
                  </View>

                  <View style={styles.courseFooter}>
                    <Text style={styles.courseDate}>
                      🕐 {formatDate(course.coursier_assigne_at || course.created_at)}
                    </Text>
                    <Text style={styles.courseTotal}>
                      💰 {course.total?.toLocaleString()} F
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },

  // HEADER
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
  titre: {
    fontSize: 18, fontWeight: 'bold', color: 'white',
    flex: 1, textAlign: 'center',
  },
  badgeHeader: {
    backgroundColor: '#FF8C42',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    minWidth: 40,
    alignItems: 'center',
  },
  badgeHeaderText: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  // LOADING
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // SCROLL
  scrollContent: { padding: 15 },

  // STATS
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 12,
    flex: 1,
    marginHorizontal: 4,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statNumber: { fontSize: 22, fontWeight: 'bold', color: '#2196F3' },
  statLabel: {
    fontSize: 11, color: '#666', marginTop: 4, textAlign: 'center',
  },

  // SUBTITLE
  subtitle: {
    fontSize: 13, color: '#666',
    marginBottom: 15, fontWeight: '500',
  },

  // COURSE CARD
  courseCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  courseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F5F5F5',
  },
  courseRef: {
    fontSize: 14, fontWeight: 'bold', color: '#2196F3',
  },
  statusBadge: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
  },
  statusBadgeText: { fontSize: 11, fontWeight: 'bold' },

  courseAddressRow: {
    flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10,
  },
  courseAddressIcon: { fontSize: 16, marginRight: 8 },
  courseAddress: {
    flex: 1, fontSize: 14, color: '#333',
    lineHeight: 19, fontWeight: '500',
  },

  courseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F5F5F5',
  },
  courseDate: { fontSize: 12, color: '#666' },
  courseTotal: { fontSize: 14, fontWeight: 'bold', color: '#2E7D32' },

  // EMPTY
  emptyContainer: {
    alignItems: 'center', padding: 40, marginTop: 40,
  },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: {
    fontSize: 20, fontWeight: 'bold', color: '#333',
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 14, color: '#999',
    textAlign: 'center', lineHeight: 20,
  },
});