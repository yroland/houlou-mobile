import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Alert, ActivityIndicator, Image, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useLivreur } from '../../context/LivreurContext';
import { useToast } from '../../components/Toast';
import { supabaseFetch } from '../../context/SupabaseContext';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';

const TYPES_VEHICULE = [
  { id: 'moto', label: 'Moto', icone: '🏍️' },
  { id: 'velo', label: 'Vélo', icone: '🚲' },
  { id: 'voiture', label: 'Voiture', icone: '🚗' },
  { id: 'tricycle', label: 'Tricycle', icone: '🛺' },
];

export default function LivreurProfileScreen({ navigation }: any) {
  const { livreur, reloadLivreur } = useLivreur();
  const { showToast } = useToast();
  const insets = useSafeAreaInsets();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Champs éditables
  const [telephone, setTelephone] = useState(livreur?.telephone || '');
  const [typeVehicule, setTypeVehicule] = useState(livreur?.type_vehicule || '');
  const [couleurVehicule, setCouleurVehicule] = useState(livreur?.couleur_vehicule || '');
  const [matricule, setMatricule] = useState(livreur?.matricule || '');
  const [zonePreferee, setZonePreferee] = useState(livreur?.zone_preferee || '');
  const [photo, setPhoto] = useState(livreur?.photo || null);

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
    if (!livreur) return;

    if (!telephone.trim()) {
      showToast('Le téléphone est obligatoire', 'error');
      return;
    }
    if (telephone.length < 10) {
      showToast('Le téléphone doit contenir 10 chiffres', 'error');
      return;
    }

    setSaving(true);
    try {
      await supabaseFetch(`livreurs?id=eq.${livreur.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          telephone: telephone.trim(),
          type_vehicule: typeVehicule,
          couleur_vehicule: couleurVehicule.trim(),
          matricule: matricule.trim() || null,
          zone_preferee: zonePreferee || null,
          photo: photo,
        }),
      });

      await reloadLivreur();
      showToast('✅ Profil mis à jour !', 'success');
      setEditing(false);
    } catch (err: any) {
      console.error('❌ Erreur sauvegarde:', err.message);
      showToast('Erreur lors de la sauvegarde', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ============ ANNULER ============
  const handleCancel = () => {
    if (!livreur) return;
    setTelephone(livreur.telephone || '');
    setTypeVehicule(livreur.type_vehicule || '');
    setCouleurVehicule(livreur.couleur_vehicule || '');
    setMatricule(livreur.matricule || '');
    setZonePreferee(livreur.zone_preferee || '');
    setPhoto(livreur.photo || null);
    setEditing(false);
  };

  if (!livreur) return null;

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
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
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
            <Text style={styles.fieldValue}>{livreur.nom}</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Email</Text>
            <Text style={styles.fieldValue}>{livreur.email || '—'}</Text>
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
              <Text style={styles.fieldValue}>{livreur.telephone}</Text>
            )}
          </View>
        </View>

        {/* VÉHICULE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Mon véhicule</Text>

          {editing ? (
            <>
              <Text style={styles.fieldLabel}>Type de véhicule</Text>
              <View style={styles.vehiculeGrid}>
                {TYPES_VEHICULE.map((type) => (
                  <TouchableOpacity
                    key={type.id}
                    style={[
                      styles.vehiculeCard,
                      typeVehicule === type.id && styles.vehiculeCardSelected,
                    ]}
                    onPress={() => setTypeVehicule(type.id)}
                  >
                    <Text style={styles.vehiculeIcon}>{type.icone}</Text>
                    <Text style={[
                      styles.vehiculeText,
                      typeVehicule === type.id && styles.vehiculeTextSelected,
                    ]}>
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.fieldLabel}>Couleur</Text>
              <TextInput
                style={styles.input}
                value={couleurVehicule}
                onChangeText={setCouleurVehicule}
                placeholder="Ex: Noir, Rouge..."
                placeholderTextColor="#999"
              />

              <Text style={styles.fieldLabel}>Matricule</Text>
              <TextInput
                style={styles.input}
                value={matricule}
                onChangeText={setMatricule}
                placeholder="Ex: AB-1234-CI"
                placeholderTextColor="#999"
                autoCapitalize="characters"
              />
            </>
          ) : (
            <>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Type</Text>
                <Text style={styles.fieldValue}>{livreur.type_vehicule || '—'}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Couleur</Text>
                <Text style={styles.fieldValue}>{livreur.couleur_vehicule || '—'}</Text>
              </View>
              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Matricule</Text>
                <Text style={styles.fieldValue}>{livreur.matricule || '—'}</Text>
              </View>
            </>
          )}
        </View>

        {/* ZONE */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Zone préférée</Text>
          {editing ? (
            <TextInput
              style={styles.input}
              value={zonePreferee}
              onChangeText={setZonePreferee}
              placeholder="Ex: Cocody, Yopougon..."
              placeholderTextColor="#999"
            />
          ) : (
            <Text style={styles.fieldValue}>{livreur.zone_preferee || 'Non définie'}</Text>
          )}
        </View>

        {/* STATUTS (lecture seule) */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Statut du compte</Text>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Statut</Text>
            <Text style={[
              styles.fieldValue,
              livreur.status === 'actif' && { color: '#2E7D32' },
              livreur.status === 'en_attente_validation' && { color: '#FF8C42' },
            ]}>
              {livreur.status === 'actif' ? '✅ Actif' :
               livreur.status === 'en_attente_validation' ? '⏳ En attente' :
               livreur.status}
            </Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Note moyenne</Text>
            <Text style={styles.fieldValue}>⭐ {livreur.note_moyenne || '5.0'}/5</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Total livraisons</Text>
            <Text style={styles.fieldValue}>{livreur.total_livraisons || 0}</Text>
          </View>
        </View>

        {/* BOUTON SAUVEGARDER */}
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

  scrollContent: { padding: 15 },

  // PHOTO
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

  // SECTION
  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: {
    fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12,
  },

  // FIELD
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
    marginTop: 8, marginBottom: 8,
  },

  // VÉHICULE
  vehiculeGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10,
  },
  vehiculeCard: {
    flex: 1, minWidth: '45%', backgroundColor: 'white',
    borderRadius: 10, padding: 12, alignItems: 'center',
    borderWidth: 2, borderColor: '#E0E0E0',
  },
  vehiculeCardSelected: { borderColor: '#FF8C42', backgroundColor: '#FFF3E0' },
  vehiculeIcon: { fontSize: 26, marginBottom: 4 },
  vehiculeText: { fontSize: 12, color: '#666', fontWeight: '600' },
  vehiculeTextSelected: { color: '#FF8C42' },

  // SAVE
  saveBtn: {
    backgroundColor: '#2E7D32', padding: 16, borderRadius: 14,
    alignItems: 'center', justifyContent: 'center', marginTop: 10,
    shadowColor: '#2E7D32',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  saveBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
});