import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useCoursier } from '../../context/CoursierContext';
import { useAuth } from '../../context/AuthContext'; 
import { useToast } from '../../components/Toast';
import { supabaseFetch } from '../../context/SupabaseContext';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

export default function CoursierProfileScreen({ navigation }: any) {
  const { coursier, reloadCoursier } = useCoursier();
  const { signOut } = useAuth(); 
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [telephone, setTelephone] = useState(coursier?.telephone || '');
  const [quartier, setQuartier] = useState(coursier?.quartier || '');
  const [zonePreferee, setZonePreferee] = useState(coursier?.zone_preferee || '');
  const [photo, setPhoto] = useState(coursier?.photo || null);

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
              await signOut();
              // Le RootNavigator gère la redirection automatiquement
            } catch (error) {
              showToast('Erreur lors de la déconnexion', 'error');
            }
          },
        },
      ]
    );
  };

  // ============ PICK IMAGE ============
  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à la galerie');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });
      if (!result.canceled && result.assets[0].uri) {
        setPhoto(result.assets[0].uri);
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'ouvrir la galerie');
    }
  };

  // ============ SAUVEGARDER ============
  const handleSave = async () => {
    if (!coursier) return;

    if (!telephone.trim() || telephone.length < 10) {
      showToast('Téléphone invalide (10 chiffres)', 'error');
      return;
    }

    setSaving(true);
    try {
      await supabaseFetch(`coursiers?id=eq.${coursier.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          telephone: telephone.trim(),
          quartier: quartier.trim() || null,
          zone_preferee: zonePreferee || null,
          photo: photo,
        }),
      });

      await reloadCoursier();
      showToast('✅ Profil mis à jour !', 'success');
      setEditing(false);
    } catch (err: any) {
      console.error('❌ Erreur:', err.message);
      showToast('Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!coursier) return;
    setTelephone(coursier.telephone || '');
    setQuartier(coursier.quartier || '');
    setZonePreferee(coursier.zone_preferee || '');
    setPhoto(coursier.photo || null);
    setEditing(false);
  };

  if (!coursier) return null;

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => {
          lightHaptic();
          navigation.goBack();
        }}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mon profil</Text>
        <TouchableOpacity onPress={() => {
          lightHaptic();
          if (editing) handleCancel();
          else setEditing(true);
        }}>
          <Text style={styles.editBtnText}>
            {editing ? 'Annuler' : '✏️ Modifier'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollContent}
        // ✅ On ajoute un paddingBottom pour ne pas que le contenu soit caché par le bouton absolu
        contentContainerStyle={{ paddingBottom: 100 }} 
        showsVerticalScrollIndicator={false}
      >
        {/* PHOTO */}
        <View style={styles.photoSection}>
          <TouchableOpacity
            onPress={editing ? pickImage : undefined}
            style={styles.photoContainer}
            disabled={!editing}
          >
            {photo ? (
              <Image source={{ uri: photo }} style={styles.photo} />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Text style={styles.photoPlaceholderText}>👤</Text>
              </View>
            )}
            {editing && (
              <View style={styles.editPhotoBadge}>
                <Text style={styles.editPhotoBadgeText}>📷</Text>
              </View>
            )}
          </TouchableOpacity>
          <Text style={styles.photoHint}>
            {editing ? 'Appuyez pour changer' : 'Photo de profil'}
          </Text>
        </View>

        {/* INFOS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Informations personnelles</Text>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Nom complet</Text>
            <Text style={styles.fieldValue}>{coursier.nom}</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <Text style={styles.fieldValue}>{coursier.email || '—'}</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Téléphone *</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={telephone}
                onChangeText={(t) => setTelephone(t.replace(/[^0-9]/g, ''))}
                keyboardType="phone-pad"
                maxLength={10}
                placeholder="0708091011"
                placeholderTextColor="#999"
              />
            ) : (
              <Text style={styles.fieldValue}>{coursier.telephone}</Text>
            )}
          </View>
        </View>

        {/* ZONE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ma zone</Text>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Quartier</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={quartier}
                onChangeText={setQuartier}
                placeholder="Ex: Cocody, Angré..."
                placeholderTextColor="#999"
              />
            ) : (
              <Text style={styles.fieldValue}>{coursier.quartier || '—'}</Text>
            )}
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Zone préférée</Text>
            {editing ? (
              <TextInput
                style={styles.input}
                value={zonePreferee}
                onChangeText={setZonePreferee}
                placeholder="Ex: Cocody..."
                placeholderTextColor="#999"
              />
            ) : (
              <Text style={styles.fieldValue}>{coursier.zone_preferee || '—'}</Text>
            )}
          </View>
        </View>

        {/* STATUTS */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statut du compte</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Statut</Text>
            <Text style={[
              styles.fieldValue,
              coursier.status === 'actif' && { color: '#2E7D32' },
              coursier.status === 'en_attente_validation' && { color: '#FF8C42' },
            ]}>
              {coursier.status === 'actif' ? '✅ Actif' :
               coursier.status === 'en_attente_validation' ? '⏳ En attente' :
               coursier.status}
            </Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Total courses</Text>
            <Text style={styles.fieldValue}>{coursier.total_courses || 0}</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Note moyenne</Text>
            <Text style={styles.fieldValue}>⭐ {coursier.note_moyenne || '5.0'}/5</Text>
          </View>
        </View>

        {editing && (
          <AnimatedPressable
            onPress={handleSave}
            style={styles.saveBtn}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.saveBtnText}>💾 Enregistrer les modifications</Text>
            )}
          </AnimatedPressable>
        )}
      </ScrollView>

      {/* ✅ BOUTON DÉCONNEXION - FIXÉ EN ABSOLU COMME LA BOTTOM NAV */}
      <View style={[
        styles.bottomBar, 
        { paddingBottom: Math.max(insets.bottom, 15) } // ✅ Respecte la SafeArea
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingBottom: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 18, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  editBtnText: { color: 'white', fontSize: 14, fontWeight: 'bold' },
  scrollContent: { flex: 1, padding: 15 },

  photoSection: { alignItems: 'center', marginBottom: 20 },
  photoContainer: { position: 'relative' },
  photo: {
    width: 110, height: 110, borderRadius: 55,
    borderWidth: 3, borderColor: '#2E7D32',
  },
  photoPlaceholder: {
    width: 110, height: 110, borderRadius: 55,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#2E7D32', borderStyle: 'dashed',
  },
  photoPlaceholderText: { fontSize: 45 },
  editPhotoBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#FF8C42', width: 35, height: 35, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#F9F6F0',
  },
  editPhotoBadgeText: { fontSize: 15 },
  photoHint: { marginTop: 10, fontSize: 13, color: '#666', fontWeight: '500' },

  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12,
  },

  field: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  fieldLabel: { fontSize: 13, color: '#666', fontWeight: '500' },
  fieldValue: { fontSize: 13, color: '#333', fontWeight: '600', maxWidth: '60%', textAlign: 'right' },

  input: {
    backgroundColor: '#F5F5F5', borderRadius: 10, padding: 12,
    fontSize: 14, borderWidth: 1, borderColor: '#E0E0E0',
    marginTop: 8, marginBottom: 8, minWidth: '50%',
  },

  saveBtn: {
    backgroundColor: '#2E7D32', padding: 16, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginTop: 10,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  saveBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },

  // ✅ LE SECRET EST ICI : POSITION ABSOLUE
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 15,
    paddingTop: 15,
    backgroundColor: '#F9F6F0', // Même couleur que le fond pour ne pas voir de coupure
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