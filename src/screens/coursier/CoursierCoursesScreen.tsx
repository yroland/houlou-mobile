import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCoursier } from '../../context/CoursierContext';
import { useToast } from '../../components/Toast';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

export default function CoursierCoursesScreen({ navigation }: any) {
  const { coursier, availableCourses, acceptCourse, reloadCoursier } = useCoursier();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [loadingId, setLoadingId] = useState<number | null>(null);

  const onRefresh = async () => {
    setRefreshing(true);
    await reloadCoursier();
    setRefreshing(false);
  };

  // ✅ Ouvre le détail en mode PREVIEW
  const handleViewDetail = (course: any) => {
    lightHaptic();
    navigation.navigate('CoursierCourseDetail', {
      courseId: course.id,
      previewMode: true,
    });
  };

  // ✅ Accepte directement depuis la carte
  const handleAccept = (course: any) => {
    lightHaptic();
    Alert.alert(
      '🏃 Accepter la course ?',
      `📍 ${course.adresse}\n\n` +
      `💰 Total commande : ${course.total?.toLocaleString()} FCFA\n\n` +
      `Vous devrez acheter les articles au marché puis confirmer la course.`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: '✅ Accepter',
          onPress: async () => {
            setLoadingId(course.id);
            const success = await acceptCourse(course.id);
            setLoadingId(null);

            if (success) {
              showToast('Course acceptée !', 'success');
              navigation.replace('CoursierCourseDetail', { courseId: course.id });
            } else {
              showToast('Impossible d\'accepter', 'error');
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
        <Text style={styles.titre}>Courses disponibles</Text>
        <View style={styles.badgeHeader}>
          <Text style={styles.badgeHeaderText}>{availableCourses.length}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {availableCourses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>🔍</Text>
            <Text style={styles.emptyTitle}>Aucune course</Text>
            <Text style={styles.emptyText}>
              {coursier?.is_online
                ? 'Aucune commande disponible.\nTirez vers le bas pour actualiser.'
                : 'Passez en ligne pour voir les courses.'}
            </Text>
            <AnimatedPressable onPress={onRefresh} style={styles.refreshBtn}>
              <Text style={styles.refreshBtnText}>🔄 Actualiser</Text>
            </AnimatedPressable>
          </View>
        ) : (
          <>
            <Text style={styles.subtitle}>
              {availableCourses.length} course{availableCourses.length > 1 ? 's' : ''} disponible{availableCourses.length > 1 ? 's' : ''}
            </Text>

            {availableCourses.map((course) => {
              const isLoading = loadingId === course.id;
              return (
                <View key={course.id} style={styles.courseCard}>
                  {/* ✅ Zone cliquable pour voir le détail */}
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleViewDetail(course)}
                  >
                    <View style={styles.courseHeader}>
                      <Text style={styles.courseRef}>
                        N° {course.reference || course.id}
                      </Text>
                      <View style={styles.priceBadge}>
                        <Text style={styles.priceBadgeText}>
                          💰 {course.total?.toLocaleString()} F
                        </Text>
                      </View>
                    </View>

                    <View style={styles.courseAddressRow}>
                      <Text style={styles.courseAddressIcon}>📍</Text>
                      <Text style={styles.courseAddress} numberOfLines={2}>
                        {course.adresse}
                      </Text>
                    </View>

                    <View style={styles.courseDetails}>
                      <View style={styles.courseDetailItem}>
                        <Text style={styles.courseDetailIcon}>📞</Text>
                        <Text style={styles.courseDetailText}>{course.telephone}</Text>
                      </View>
                      <View style={styles.courseDetailItem}>
                        <Text style={styles.courseDetailIcon}>🕐</Text>
                        <Text style={styles.courseDetailText}>
                          {new Date(course.created_at).toLocaleTimeString('fr-FR', {
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </Text>
                      </View>
                    </View>

                    {course.instructions && (
                      <View style={styles.instructionBox}>
                        <Text style={styles.instructionText} numberOfLines={2}>
                          📝 {course.instructions}
                        </Text>
                      </View>
                    )}

                    {/* ✅ Hint visuel */}
                    <View style={styles.viewDetailHint}>
                      <Text style={styles.viewDetailHintText}>
                        👁️ Appuyez pour voir les articles
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Bouton Accepter */}
                  <AnimatedPressable
                    onPress={() => handleAccept(course)}
                    style={[
                      styles.acceptBtn,
                      isLoading && styles.acceptBtnLoading,
                    ]}
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <ActivityIndicator color="white" size="small" />
                    ) : (
                      <Text style={styles.acceptBtnText}>✅ Accepter la course</Text>
                    )}
                  </AnimatedPressable>
                </View>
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
  scrollContent: { padding: 15 },
  emptyContainer: { alignItems: 'center', padding: 40, marginTop: 40 },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  emptyText: {
    fontSize: 14, color: '#999', textAlign: 'center',
    lineHeight: 20, marginBottom: 25,
  },
  refreshBtn: {
    backgroundColor: '#2E7D32', paddingHorizontal: 30,
    paddingVertical: 12, borderRadius: 25,
  },
  refreshBtnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  subtitle: { fontSize: 13, color: '#666', marginBottom: 15, fontWeight: '500' },
  courseCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 4, elevation: 2,
  },
  courseHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  courseRef: { fontSize: 14, fontWeight: 'bold', color: '#2196F3' },
  priceBadge: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 10,
    paddingVertical: 4, borderRadius: 12,
  },
  priceBadgeText: { fontSize: 13, color: '#2E7D32', fontWeight: 'bold' },
  courseAddressRow: {
    flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10,
  },
  courseAddressIcon: { fontSize: 16, marginRight: 8 },
  courseAddress: {
    flex: 1, fontSize: 14, color: '#333',
    lineHeight: 19, fontWeight: '500',
  },
  courseDetails: { flexDirection: 'row', gap: 15, marginBottom: 12 },
  courseDetailItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  courseDetailIcon: { fontSize: 13 },
  courseDetailText: { fontSize: 12, color: '#666' },
  instructionBox: {
    backgroundColor: '#FFF3E0', padding: 10, borderRadius: 8, marginBottom: 12,
  },
  instructionText: { fontSize: 12, color: '#E65100', lineHeight: 16 },
  viewDetailHint: {
    backgroundColor: '#F0F7FF',
    paddingVertical: 8, paddingHorizontal: 10,
    borderRadius: 8, marginBottom: 12,
    alignItems: 'center',
  },
  viewDetailHintText: { fontSize: 12, color: '#2196F3', fontWeight: '600' },
  acceptBtn: {
    backgroundColor: '#2196F3', padding: 14, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', minHeight: 48,
  },
  acceptBtnLoading: { opacity: 0.7 },
  acceptBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
});