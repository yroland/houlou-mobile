import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Alert, Linking, Image // ✅ Image importée
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as Speech from 'expo-speech';
import { useCoursier } from '../../context/CoursierContext';
import { useToast } from '../../components/Toast';
import { supabaseFetch } from '../../context/SupabaseContext';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

export default function CoursierCourseDetailScreen({ navigation, route }: any) {
  const { courseId, previewMode = false } = route.params || {};
  const { updateCourseStatus, reloadCoursier, acceptCourse } = useCoursier();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [course, setCourse] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // ============ CHARGEMENT ============
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        console.log('🔍 Chargement course ID:', courseId, 'Mode:', previewMode ? 'PREVIEW' : 'NORMAL');

        const data = await supabaseFetch(
          `commandes?select=*&id=eq.${courseId}`
        );

        if (data && data.length > 0) {
          setCourse(data[0]);

          const itemsData = await supabaseFetch(
            `items_commande?select=*,produits(nom,image,prix)&commande_id=eq.${courseId}`
          );
          setItems(itemsData || []);
          console.log('📊 Nombre items:', itemsData?.length || 0);
        }
      } catch (err: any) {
        console.error('❌ Erreur chargement:', err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [courseId]);

  // ============ LECTURE VOCALE ============
  const handleSpeak = () => {
    lightHaptic();

    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }

        const articlesTexte = items
      .map((item) => {
        const nom = item.produits?.nom || 'Produit';
        const qte = item.quantite || 1;
        // On récupère le prix du produit (qui est dans item.produits.prix)
        const prix = item.produits?.prix || '0';
        // On nettoie le prix pour ne garder que le nombre (ex: "800 FCFA" -> "800")
        const prixNombre = parseInt(prix.replace(/[^0-9]/g, ''), 10) || 0;
        
        // On formate la phrase : "2 Tomates fraîches, 1600 francs"
        const totalPourCetArticle = prixNombre * qte;
        return `${qte} ${nom}, ${totalPourCetArticle} francs`;
      })
      .join('. ');

    const texte = `Liste des courses. ${articlesTexte}. Fin de la liste.`;
    console.log('🔊 Lecture:', texte);

    Speech.speak(texte, {
      language: 'fr-FR',
      rate: 0.9,
      onStart: () => setIsSpeaking(true),
      onDone: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  // ============ APPEL CLIENT ============
  const handleCallClient = () => {
    if (!course?.telephone) {
      showToast('Numéro indisponible', 'error');
      return;
    }
    lightHaptic();
    Linking.openURL(`tel:${course.telephone}`);
  };

  // ============ ACCEPTER (mode PREVIEW) ============
  const handleAccept = () => {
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
            setUpdating(true);
            try {
              const success = await acceptCourse(courseId);
              if (success) {
                showToast('Course acceptée !', 'success');
                navigation.replace('CoursierCourseDetail', { courseId });
              } else {
                showToast('Impossible d\'accepter', 'error');
              }
            } catch (err: any) {
              showToast('Erreur', 'error');
            } finally {
              setUpdating(false);
            }
          },
        },
      ]
    );
  };

  // ============ TERMINER (mode NORMAL) ============
  const handleComplete = () => {
    lightHaptic();
    Alert.alert(
      '✅ Terminer la course ?',
      'Confirmez que vous avez acheté tous les articles et que le colis est prêt pour le livreur.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            setUpdating(true);
            try {
              await updateCourseStatus(courseId, 'en_cours');
              await reloadCoursier();
              showToast('✅ Course terminée, colis prêt !', 'success');
              navigation.goBack();
            } catch (err: any) {
              console.error('❌ Erreur finalisation:', err.message);
              showToast('Erreur lors de la validation', 'error');
            } finally {
              setUpdating(false);
            }
          },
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
          <Text style={styles.titre}>Course</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement de la course...</Text>
        </View>
      </View>
    );
  }

  if (!course) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Course</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyTitle}>Course introuvable</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* HEADER */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity
          onPress={() => {
            lightHaptic();
            if (isSpeaking) Speech.stop();
            navigation.goBack();
          }}
        >
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>
          {previewMode ? 'Aperçu' : 'Course'} N°{course.reference || course.id}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 20) + 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* ✅ Bandeau PREVIEW */}
        {previewMode && (
          <View style={styles.previewBanner}>
            <Text style={styles.previewBannerText}>
              👁️ Mode aperçu — Vérifiez les articles avant d'accepter
            </Text>
          </View>
        )}

        {/* CLIENT */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👤 Client</Text>
          <AnimatedPressable onPress={handleCallClient} style={styles.callBtn}>
            <Text style={styles.callBtnText}>
              📞 Appeler {course.telephone}
            </Text>
          </AnimatedPressable>
        </View>

        {/* LISTE DES COURSES */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🛒 Liste des courses</Text>
            <TouchableOpacity style={styles.speakBtn} onPress={handleSpeak}>
              <Text style={styles.speakBtnText}>
                {isSpeaking ? '⏸️ Stop' : '🔊 Écouter'}
              </Text>
            </TouchableOpacity>
          </View>

          {items.length === 0 ? (
            <Text style={styles.emptyItems}>
              Aucun article dans cette commande
            </Text>
          ) : (
            items.map((item, index) => {
              const isUrl = item.produits?.image?.startsWith('http'); // ✅ Vérification URL/Emoji

              return (
                <View key={item.id || index} style={styles.itemRow}>
                  <View style={styles.itemNumber}>
                    <Text style={styles.itemNumberText}>{index + 1}</Text>
                  </View>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.produits?.nom || 'Produit'}
                    </Text>
                    <Text style={styles.itemQty}>
                      Quantité : {item.quantite || 1}
                    </Text>
                  </View>
                  
                  {/* ✅ CORRECTION IMAGE/EMOJI */}
                  <View style={styles.itemImageContainer}>
                    {isUrl ? (
                      <Image 
                        source={{ uri: item.produits.image }} 
                        style={{ width: '100%', height: '100%', borderRadius: 20 }} 
                        resizeMode="cover"
                      />
                    ) : (
                      <Text style={styles.itemIcon}>
                        {item.produits?.image || '📦'}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* ADRESSE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Adresse de livraison</Text>
          <Text style={styles.addressText}>{course.adresse}</Text>
        </View>

        {/* INSTRUCTIONS */}
        {course.instructions && course.instructions.trim() !== '' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>📝 Instructions</Text>
            <Text style={styles.instructionText}>{course.instructions}</Text>
          </View>
        )}

        {/* ACTIONS */}
        <View style={styles.actionsContainer}>
          {previewMode ? (
            <AnimatedPressable
              onPress={handleAccept}
              style={[styles.actionBtn, styles.actionBtnAccept]}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>
                  ✅ Accepter cette course
                </Text>
              )}
            </AnimatedPressable>
          ) : (
            <AnimatedPressable
              onPress={handleComplete}
              style={[styles.actionBtn, styles.actionBtnSuccess]}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>
                  ✅ J'ai terminé les courses
                </Text>
              )}
            </AnimatedPressable>
          )}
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
  loadingText: { marginTop: 15, fontSize: 15, color: '#666' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  emptyEmoji: { fontSize: 70, marginBottom: 20 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  scrollContent: { padding: 15 },
  previewBanner: {
    backgroundColor: '#E3F2FD', paddingVertical: 12, paddingHorizontal: 15,
    borderRadius: 12, marginBottom: 15, borderLeftWidth: 4, borderLeftColor: '#2196F3',
  },
  previewBannerText: { fontSize: 13, color: '#0D47A1', fontWeight: '600', textAlign: 'center' },
  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  callBtn: {
    backgroundColor: '#E8F5E9', padding: 12,
    borderRadius: 10, alignItems: 'center',
  },
  callBtnText: { color: '#2E7D32', fontSize: 15, fontWeight: 'bold' },
  speakBtn: {
    backgroundColor: '#FFF3E0', paddingHorizontal: 12,
    paddingVertical: 6, borderRadius: 15,
  },
  speakBtnText: { color: '#E65100', fontSize: 13, fontWeight: 'bold' },
  emptyItems: { fontSize: 13, color: '#999', textAlign: 'center', paddingVertical: 20 },
  itemRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  itemNumber: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 12,
  },
  itemNumberText: { fontSize: 13, fontWeight: 'bold', color: '#2E7D32' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: '#333' },
  itemQty: { fontSize: 12, color: '#666', marginTop: 3 },
  
  // ✅ Nouveau style pour l'image de l'article
  itemImageContainer: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center', alignItems: 'center',
    marginLeft: 10,
    overflow: 'hidden', // Pour que l'image respecte le border radius
  },
  itemIcon: { fontSize: 26 },
  
  addressText: { fontSize: 14, color: '#333', lineHeight: 20, fontWeight: '500' },
  instructionText: { fontSize: 13, color: '#E65100', lineHeight: 19, fontStyle: 'italic' },
  actionsContainer: { marginTop: 10, marginBottom: 20 },
  actionBtn: {
    padding: 16, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center',
    minHeight: 54,
  },
  actionBtnSuccess: {
    backgroundColor: '#2E7D32',
    shadowColor: '#2E7D32', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  actionBtnAccept: {
    backgroundColor: '#2196F3',
    shadowColor: '#2196F3', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  actionBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});