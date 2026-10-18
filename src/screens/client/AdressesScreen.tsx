import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  TextInput, Alert, ActivityIndicator, RefreshControl, Platform
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { useAuth } from '../../context/AuthContext';

// Import conditionnel de la localisation (mobile uniquement)
let Location: any = null;
if (Platform.OS !== 'web') {
  Location = require('expo-location');
}

type Adresse = {
  id: string;
  libelle: string;
  adresse: string;
  par_defaut: boolean;
};

export default function AdressesScreen({ navigation }: any) {
  const { user: authUser } = useAuth();
  const [adresses, setAdresses] = useState<Adresse[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newLibelle, setNewLibelle] = useState('');
  const [newAdresse, setNewAdresse] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);

  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  // ============ CHARGEMENT DES ADRESSES ============
  const fetchAdresses = useCallback(async () => {
    try {
      setLoading(true);
      console.log('📍 Chargement des adresses...');

      const data = await supabaseFetch(
        `adresses?select=id,libelle,adresse,par_defaut&user_id=eq.${userId}&order=par_defaut.desc,created_at.desc`
      );

      console.log('✅ Adresses récupérées:', data?.length || 0);
      setAdresses(data || []);
    } catch (err: any) {
      console.error('❌ Erreur chargement adresses:', err.message);
      setAdresses([]);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchAdresses();
  }, [fetchAdresses]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchAdresses();
    setRefreshing(false);
  }, [fetchAdresses]);

  // ============ REVERSE GEOCODING (GPS → Adresse) ============
  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      console.log('🌍 Reverse geocoding:', latitude, longitude);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1&accept-language=fr`,
        {
          headers: { 'User-Agent': 'HOULOU-App/1.0' },
        }
      );
      const data = await response.json();
      console.log('✅ Adresse trouvée:', data.display_name);

      const addr = data.address || {};
      const parts = [];
      if (addr.road) parts.push(addr.road);
      if (addr.suburb) parts.push(addr.suburb);
      if (addr.city || addr.town || addr.village) {
        parts.push(addr.city || addr.town || addr.village);
      }

      return parts.length > 0 ? parts.join(', ') : data.display_name;
    } catch (err: any) {
      console.error('❌ Reverse geocoding échoué:', err.message);
      return `Position GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
    }
  };

  // ============ BOUTON UTILISER MA POSITION ============
  const handleUseCurrentPosition = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Info', 'Fonctionnalité disponible sur mobile uniquement');
      return;
    }

    try {
      setLoadingLocation(true);
      console.log('📍 Récupération position actuelle...');

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à votre position');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const { latitude, longitude } = location.coords;
      console.log('📍 Position:', latitude, longitude);

      const address = await reverseGeocode(latitude, longitude);
      setNewAdresse(address);
      Alert.alert('✅ Position détectée', 'Adresse remplie automatiquement');
    } catch (error: any) {
      console.error('❌ Erreur position:', error);
      Alert.alert('Erreur', 'Impossible de récupérer votre position');
    } finally {
      setLoadingLocation(false);
    }
  };

  // ============ OUVERTURE DU FORMULAIRE ============
  const openAddForm = () => {
    setEditingId(null);
    setNewLibelle('');
    setNewAdresse('');
    setShowForm(true);
  };

  const openEditForm = (adresse: Adresse) => {
    setEditingId(adresse.id);
    setNewLibelle(adresse.libelle);
    setNewAdresse(adresse.adresse);
    setShowForm(true);
  };

  // ============ SAUVEGARDER ============
  const saveAdresse = async () => {
    if (!newLibelle.trim() || !newAdresse.trim()) {
      Alert.alert('Erreur', 'Tous les champs sont obligatoires');
      return;
    }

    setSaving(true);
    try {
      if (editingId !== null) {
        console.log('✏️ Modification adresse:', editingId);
        await supabaseFetch(`adresses?id=eq.${editingId}`, {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            libelle: newLibelle,
            adresse: newAdresse,
          }),
        });
        Alert.alert('✅ Succès', 'Adresse modifiée');
      } else {
        console.log('➕ Ajout nouvelle adresse');
        const isFirstAddress = adresses.length === 0;

        await supabaseFetch('adresses', {
          method: 'POST',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            user_id: userId,
            libelle: newLibelle,
            adresse: newAdresse,
            par_defaut: isFirstAddress,
          }),
        });
        Alert.alert('✅ Succès', 'Adresse ajoutée');
      }

      setNewLibelle('');
      setNewAdresse('');
      setEditingId(null);
      setShowForm(false);
      await fetchAdresses();
    } catch (err: any) {
      console.error('❌ Erreur sauvegarde:', err.message);
      Alert.alert('Erreur', 'Impossible de sauvegarder l\'adresse');
    } finally {
      setSaving(false);
    }
  };

  // ============ SUPPRIMER ============
  const deleteAdresse = (id: string) => {
    Alert.alert(
      'Supprimer',
      'Voulez-vous vraiment supprimer cette adresse ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Supprimer', 
          style: 'destructive',
          onPress: async () => {
            try {
              await supabaseFetch(`adresses?id=eq.${id}`, { method: 'DELETE' });
              Alert.alert('✅ Succès', 'Adresse supprimée');
              await fetchAdresses();
            } catch (err: any) {
              console.error('❌ Erreur suppression:', err.message);
              Alert.alert('Erreur', 'Impossible de supprimer');
            }
          }
        }
      ]
    );
  };

  // ============ DÉFINIR PAR DÉFAUT ============
  const setDefault = async (id: string) => {
    try {
      console.log('⭐ Définition par défaut:', id);
      await supabaseFetch(
        `adresses?user_id=eq.${userId}&par_defaut=eq.true`,
        {
          method: 'PATCH',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({ par_defaut: false }),
        }
      );
      await supabaseFetch(`adresses?id=eq.${id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ par_defaut: true }),
      });
      Alert.alert('✅ Succès', 'Adresse par défaut mise à jour');
      await fetchAdresses();
    } catch (err: any) {
      console.error('❌ Erreur setDefault:', err.message);
      Alert.alert('Erreur', 'Impossible de définir par défaut');
    }
  };

  if (loading && adresses.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Mes adresses</Text>
          <TouchableOpacity onPress={openAddForm}>
            <Text style={styles.addButton}>+</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mes adresses</Text>
        <TouchableOpacity onPress={openAddForm}>
          <Text style={styles.addButton}>+</Text>
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        
        {/* Formulaire */}
        {showForm && (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>
              {editingId !== null ? '✏️ Modifier l\'adresse' : '➕ Nouvelle adresse'}
            </Text>

            <TextInput
              style={styles.input}
              placeholder="Libellé (ex: Maison, Bureau)"
              placeholderTextColor="#999"
              value={newLibelle}
              onChangeText={setNewLibelle}
            />

            <TextInput
              style={styles.input}
              placeholder="Adresse complète"
              placeholderTextColor="#999"
              value={newAdresse}
              onChangeText={setNewAdresse}
              multiline
            />

            {/* ✅ BOUTON UTILISER MA POSITION */}
            {Platform.OS !== 'web' && (
              <TouchableOpacity 
                style={styles.gpsButton}
                onPress={handleUseCurrentPosition}
                disabled={loadingLocation}
              >
                {loadingLocation ? (
                  <ActivityIndicator size="small" color="#2E7D32" />
                ) : (
                  <Text style={styles.gpsButtonText}>
                    📍 Utiliser ma position actuelle
                  </Text>
                )}
              </TouchableOpacity>
            )}

            <View style={styles.formActions}>
              <TouchableOpacity 
                style={[styles.formBtn, styles.cancelBtn]}
                onPress={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setNewLibelle('');
                  setNewAdresse('');
                }}
                disabled={saving}
              >
                <Text style={styles.cancelBtnText}>Annuler</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.formBtn, styles.saveBtn]} 
                onPress={saveAdresse}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={styles.saveBtnText}>
                    {editingId !== null ? 'Modifier' : 'Ajouter'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Liste */}
        {adresses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyEmoji}>📍</Text>
            <Text style={styles.emptyTitle}>Aucune adresse</Text>
            <Text style={styles.emptyText}>
              Ajoutez votre première adresse de livraison
            </Text>
            <TouchableOpacity style={styles.addFirstBtn} onPress={openAddForm}>
              <Text style={styles.addFirstBtnText}>+ Ajouter une adresse</Text>
            </TouchableOpacity>
          </View>
        ) : (
          adresses.map((adresse) => (
            <View key={adresse.id} style={styles.adresseCard}>
              <View style={styles.adresseHeader}>
  <Text style={styles.adresseLibelle} numberOfLines={1} ellipsizeMode="tail">
    📍 {adresse.libelle}
  </Text>
  {adresse.par_defaut && (
    <View style={styles.defaultBadge}>
      <Text style={styles.defaultBadgeText}>Par défaut</Text>
    </View>
  )}
</View>
              <Text style={styles.adresseText}>{adresse.adresse}</Text>
              
              <View style={styles.adresseActions}>
                {!adresse.par_defaut && (
                  <TouchableOpacity 
                    style={styles.actionBtn}
                    onPress={() => setDefault(adresse.id)}
                  >
                    <Text style={styles.actionBtnText}>Définir par défaut</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.editBtn]}
                  onPress={() => openEditForm(adresse)}
                >
                  <Text style={[styles.actionBtnText, styles.editBtnText]}>✏️ Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, styles.deleteBtn]}
                  onPress={() => deleteAdresse(adresse.id)}
                >
                  <Text style={[styles.actionBtnText, styles.deleteBtnText]}>🗑️ Supprimer</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25, borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500' },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  addButton: { fontSize: 32, color: 'white', fontWeight: '300' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },
  scrollContent: { padding: 15 },

  formCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15,
    marginBottom: 15, borderWidth: 2, borderColor: '#FF8C42',
  },
  formTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  input: {
    backgroundColor: '#F5F5F5', borderRadius: 10, padding: 12,
    fontSize: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E0E0E0',
  },

  // ✅ STYLES BOUTON GPS
  gpsButton: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2E7D32',
    minHeight: 44,
    justifyContent: 'center',
  },
  gpsButtonText: { color: '#2E7D32', fontSize: 14, fontWeight: '600' },

  formActions: { flexDirection: 'row', gap: 10 },
  formBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  cancelBtn: { backgroundColor: '#F5F5F5' },
  cancelBtnText: { color: '#666', fontWeight: '600' },
  saveBtn: { backgroundColor: '#FF8C42' },
  saveBtnText: { color: 'white', fontWeight: 'bold' },

  emptyContainer: { alignItems: 'center', padding: 50 },
  emptyEmoji: { fontSize: 60, marginBottom: 15 },
  emptyTitle: { fontSize: 20, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#999', textAlign: 'center', marginBottom: 20 },
  addFirstBtn: {
    backgroundColor: '#2E7D32', paddingHorizontal: 25, paddingVertical: 12,
    borderRadius: 25,
  },
  addFirstBtnText: { color: 'white', fontWeight: 'bold', fontSize: 14 },

  adresseCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  adresseHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8,
  },
  adresseLibelle: {
  fontSize: 16,
  fontWeight: 'bold',
  color: '#333',
  flex: 1,
  marginRight: 8,
},
defaultBadge: {
  backgroundColor: '#E8F5E9',
  paddingHorizontal: 8,
  paddingVertical: 3,
  borderRadius: 10,
  flexShrink: 0,
},
defaultBadgeText: { fontSize: 11, color: '#2E7D32', fontWeight: '600' },
  adresseText: { fontSize: 14, color: '#666', marginBottom: 12 },
  adresseActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actionBtn: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8,
    backgroundColor: '#F5F5F5',
  },
  actionBtnText: { fontSize: 12, color: '#666', fontWeight: '500' },
  editBtn: { backgroundColor: '#FFF3E0' },
  editBtnText: { color: '#E65100' },
  deleteBtn: { backgroundColor: '#FFEBEE' },
  deleteBtnText: { color: '#C62828' },
});