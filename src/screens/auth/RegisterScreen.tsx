import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, Image, Platform,
  KeyboardAvoidingView, Keyboard
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../context/AuthContext';
import * as ImagePicker from 'expo-image-picker';

// Map conditionnelle
let MapView: any = null;
let Marker: any = null;
let PROVIDER_GOOGLE: any = null;
let Location: any = null;

if (Platform.OS !== 'web') {
  MapView = require('react-native-maps').default;
  Marker = require('react-native-maps').Marker;
  PROVIDER_GOOGLE = require('react-native-maps').PROVIDER_GOOGLE;
  Location = require('expo-location');
}

const DEFAULT_LOCATION = {
  latitude: 5.359952,
  longitude: -4.008256,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

const TYPES_VEHICULE = [
  { id: 'moto', label: 'Moto', icone: '🏍️' },
  { id: 'velo', label: 'Vélo', icone: '🚲' },
  { id: 'voiture', label: 'Voiture', icone: '🚗' },
  { id: 'tricycle', label: 'Tricycle', icone: '🛺' },
];

const ZONES = [
  'Cocody', 'Plateau', 'Yopougon', 'Marcory',
  'Treichville', 'Koumassi', 'Abobo', 'Adjamé',
];

// ✅ Type corrigé avec 'coursier'
type UserType = 'client' | 'livreur' | 'coursier';

export default function RegisterScreen({ navigation, route }: any) {
  const { signUp } = useAuth();

  // ÉTATS COMMUNS (initialisé avec le rôle passé en paramètre)
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [telephone, setTelephone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [userType, setUserType] = useState<UserType | null>(route?.params?.userType || null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [adresse, setAdresse] = useState('');
  const [loading, setLoading] = useState(false);

  // ÉTATS MOT DE PASSE
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // ÉTAT CLAVIER
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // ÉTATS LIVREUR
  const [typeVehicule, setTypeVehicule] = useState<string>('');
  const [couleurVehicule, setCouleurVehicule] = useState('');
  const [matricule, setMatricule] = useState('');
  const [numeroCni, setNumeroCni] = useState('');
  const [photoCni, setPhotoCni] = useState<string | null>(null);
  const [numeroPermis, setNumeroPermis] = useState('');
  const [photoPermis, setPhotoPermis] = useState<string | null>(null);
  const [zonePreferee, setZonePreferee] = useState('');

  // ÉTATS COURSIER
  const [quartier, setQuartier] = useState('');
  const [zoneCoursier, setZoneCoursier] = useState('');

  // GPS
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const mapRef = useRef<any>(null);

  // RÉFÉRENCES FICHIERS WEB
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const fileCniRef = useRef<HTMLInputElement | null>(null);
  const filePermisRef = useRef<HTMLInputElement | null>(null);

  // DÉTECTION CLAVIER
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // VALIDATION MOTS DE PASSE
  const passwordsMatch = confirmPassword === '' || password === confirmPassword;
  const passwordsTooShort = password !== '' && password.length < 6;

  // VÉHICULE MOTORISÉ ?
  const isVehiculeMotorise = ['moto', 'voiture', 'tricycle'].includes(typeVehicule);

  // VALIDATION
  const isCommonFormValid =
    nom.trim() !== '' && email.trim() !== '' && telephone.trim() !== '' &&
    password.trim() !== '' && confirmPassword.trim() !== '' &&
    userType !== null && photo !== null;

  const isLivreurFormValid = userType === 'livreur' ? (
    typeVehicule !== '' && couleurVehicule.trim() !== '' &&
    numeroCni.trim() !== '' && photoCni !== null &&
    (isVehiculeMotorise ? (matricule.trim() !== '' && numeroPermis.trim() !== '' && photoPermis !== null) : true)
  ) : true;

  const isCoursierFormValid = userType === 'coursier' ? (
    numeroCni.trim() !== '' && photoCni !== null
  ) : true;

  const isFormValid = isCommonFormValid && isLivreurFormValid && isCoursierFormValid && passwordsMatch && !passwordsTooShort;

  // GESTION PHOTOS GÉNÉRIQUE
  const pickImage = async (
    setter: (uri: string) => void,
    aspect: [number, number] = [1, 1],
    camera: boolean = false
  ) => {
    try {
      const { status } = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { Alert.alert('Permission refusée', 'Autorisez l\'accès'); return; }
      const result = camera
        ? await ImagePicker.launchCameraAsync({ allowsEditing: true, aspect, quality: 0.7, cameraType: ImagePicker.CameraType.front })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, allowsEditing: true, aspect, quality: 0.7 });
      if (!result.canceled && result.assets[0].uri) setter(result.assets[0].uri);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible d\'ouvrir');
    }
  };

  const showPhotoOptions = () => {
    if (Platform.OS === 'web') fileInputRef.current?.click();
    else Alert.alert('📸 Photo de profil', 'Choisissez une option', [
      { text: 'Annuler', style: 'cancel' },
      { text: '📷 Prendre un selfie', onPress: () => pickImage(setPhoto, [1, 1], true) },
      { text: '🖼️ Galerie', onPress: () => pickImage(setPhoto) },
    ]);
  };

  const showCniOptions = () => {
    if (Platform.OS === 'web') fileCniRef.current?.click();
    else Alert.alert('📄 Photo CNI', 'Choisissez une option', [
      { text: 'Annuler', style: 'cancel' },
      { text: '📷 Prendre en photo', onPress: () => pickImage(setPhotoCni, [16, 10], true) },
      { text: '🖼️ Galerie', onPress: () => pickImage(setPhotoCni, [16, 10]) },
    ]);
  };

  const showPermisOptions = () => {
    if (Platform.OS === 'web') filePermisRef.current?.click();
    else Alert.alert('🪪 Photo permis', 'Choisissez une option', [
      { text: 'Annuler', style: 'cancel' },
      { text: '📷 Prendre en photo', onPress: () => pickImage(setPhotoPermis, [16, 10], true) },
      { text: '🖼️ Galerie', onPress: () => pickImage(setPhotoPermis, [16, 10]) },
    ]);
  };

  const handleWebFileChange = (event: any, setter: (uri: string) => void) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setter(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  // INSCRIPTION
  const handleRegister = async () => {
    if (!nom.trim()) { Alert.alert('Erreur', 'Le nom est obligatoire'); return; }
    if (!email.trim()) { Alert.alert('Erreur', 'L\'email est obligatoire'); return; }
    if (!telephone.trim()) { Alert.alert('Erreur', 'Le téléphone est obligatoire'); return; }
    if (password.length < 6) { Alert.alert('Erreur', 'Mot de passe trop court'); return; }
    if (password !== confirmPassword) { Alert.alert('Erreur', 'Les mots de passe ne correspondent pas'); return; }
    if (!userType) { Alert.alert('Erreur', 'Choisissez Client, Livreur ou Coursier'); return; }
    if (!photo) { Alert.alert('Erreur', 'La photo de profil est obligatoire'); return; }

    if (userType === 'livreur') {
      if (!typeVehicule) { Alert.alert('Erreur', 'Choisissez un type de véhicule'); return; }
      if (!couleurVehicule.trim()) { Alert.alert('Erreur', 'Couleur véhicule obligatoire'); return; }
      if (!numeroCni.trim()) { Alert.alert('Erreur', 'Numéro CNI obligatoire'); return; }
      if (!photoCni) { Alert.alert('Erreur', 'Photo CNI obligatoire'); return; }
      if (isVehiculeMotorise) {
        if (!matricule.trim()) { Alert.alert('Erreur', 'Matricule obligatoire'); return; }
        if (!numeroPermis.trim()) { Alert.alert('Erreur', 'Numéro permis obligatoire'); return; }
        if (!photoPermis) { Alert.alert('Erreur', 'Photo permis obligatoire'); return; }
      }
    }

    if (userType === 'coursier') {
      if (!numeroCni.trim()) { Alert.alert('Erreur', 'Numéro CNI obligatoire'); return; }
      if (!photoCni) { Alert.alert('Erreur', 'Photo CNI obligatoire'); return; }
    }

    setLoading(true);
    try {
      let extraData: any = undefined;

      if (userType === 'livreur') {
        extraData = {
          typeVehicule,
          couleurVehicule,
          matricule: isVehiculeMotorise ? matricule : '',
          numeroCni,
          photoCni: photoCni || undefined,
          numeroPermis: isVehiculeMotorise ? numeroPermis : undefined,
          photoPermis: isVehiculeMotorise ? photoPermis || undefined : undefined,
          zonePreferee: zonePreferee || undefined,
        };
      } else if (userType === 'coursier') {
        extraData = {
          numeroCni,
          photoCni: photoCni || undefined,
          quartier: quartier || undefined,
          zonePreferee: zoneCoursier || undefined,
        };
      }

      await signUp(email, password, nom, telephone, photo, userType, extraData);
      console.log("✅ Inscription réussie");

      if (userType === 'client') navigation.navigate('MainDrawer');
      else if (userType === 'livreur') navigation.navigate('LivreurDashboard');
      else if (userType === 'coursier') navigation.navigate('CoursierDashboard');
    } catch (error: any) {
      console.error('Erreur inscription:', error);
      Alert.alert('Erreur', error.message || 'Impossible de créer le compte');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContainer,
            keyboardVisible && { paddingBottom: 350 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Text style={styles.logo}>🛒</Text>
            <Text style={styles.titre}>HOULOU</Text>
            <Text style={styles.sousTitre}>Faire ton marché autrement</Text>
          </View>

          {/* INPUTS FICHIERS CACHÉS (WEB) */}
          {Platform.OS === 'web' && (
            <>
              <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={(e) => handleWebFileChange(e, setPhoto)} />
              <input ref={fileCniRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={(e) => handleWebFileChange(e, setPhotoCni)} />
              <input ref={filePermisRef} type="file" accept="image/*" style={{ display: 'none' }}
                onChange={(e) => handleWebFileChange(e, setPhotoPermis)} />
            </>
          )}

          {/* PHOTO DE PROFIL */}
          <View style={styles.photoSection}>
            <TouchableOpacity onPress={showPhotoOptions} style={styles.photoContainer}>
              {photo ? (
                <Image source={{ uri: photo }} style={styles.photo} />
              ) : (
                <View style={styles.photoPlaceholder}>
                  <Text style={styles.photoPlaceholderText}>📷</Text>
                </View>
              )}
              <View style={styles.editPhotoBadge}>
                <Text style={styles.editPhotoBadgeText}>✏️</Text>
              </View>
            </TouchableOpacity>
            <Text style={styles.photoHint}>
              {photo ? '✅ Photo ajoutée' : '📸 Ajoutez une photo (obligatoire)'}
            </Text>
          </View>

          {/* TYPE UTILISATEUR */}
          <Text style={styles.label}>Je suis :</Text>
          <View style={styles.userTypeContainer}>
            <TouchableOpacity
              style={[styles.userTypeCard, userType === 'client' && styles.userTypeCardSelected]}
              onPress={() => setUserType('client')}
            >
              <Text style={styles.userTypeIcon}>👤</Text>
              <Text style={styles.userTypeText}>Client</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.userTypeCard, userType === 'livreur' && styles.userTypeCardSelected]}
              onPress={() => setUserType('livreur')}
            >
              <Text style={styles.userTypeIcon}>🛵</Text>
              <Text style={styles.userTypeText}>Livreur</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.userTypeCard, userType === 'coursier' && styles.userTypeCardSelected]}
              onPress={() => setUserType('coursier')}
            >
              <Text style={styles.userTypeIcon}>🏃</Text>
              <Text style={styles.userTypeText}>Coursier</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            <TextInput style={styles.input} placeholder="Nom complet *"
              placeholderTextColor="#999" value={nom} onChangeText={setNom} />
            <TextInput style={styles.input} placeholder="Email *"
              placeholderTextColor="#999" value={email} onChangeText={setEmail}
              keyboardType="email-address" autoCapitalize="none" />
            <TextInput style={styles.input} placeholder="Téléphone *"
              placeholderTextColor="#999" value={telephone}
              onChangeText={(t) => setTelephone(t.replace(/[^0-9]/g, ''))}
              keyboardType="phone-pad" maxLength={10} />

            <View style={styles.passwordContainer}>
              <TextInput style={styles.passwordInput}
                placeholder="Mot de passe * (min. 6 caractères)"
                placeholderTextColor="#999" value={password}
                onChangeText={setPassword} secureTextEntry={!showPassword} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowPassword(!showPassword)}>
                <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
              </TouchableOpacity>
            </View>

            {passwordsTooShort && (
              <Text style={styles.errorText}>⚠️ Le mot de passe doit contenir au moins 6 caractères</Text>
            )}

            <View style={styles.passwordContainer}>
              <TextInput style={styles.passwordInput}
                placeholder="Confirmer le mot de passe *"
                placeholderTextColor="#999" value={confirmPassword}
                onChangeText={setConfirmPassword} secureTextEntry={!showConfirmPassword} />
              <TouchableOpacity style={styles.eyeButton} onPress={() => setShowConfirmPassword(!showConfirmPassword)}>
                <Text style={styles.eyeIcon}>{showConfirmPassword ? '👁️' : '👁️‍🗨️'}</Text>
              </TouchableOpacity>
            </View>

            {!passwordsMatch && (
              <Text style={styles.errorText}>❌ Les mots de passe ne correspondent pas</Text>
            )}
            {passwordsMatch && confirmPassword !== '' && !passwordsTooShort && (
              <Text style={styles.successText}>✅ Les mots de passe correspondent</Text>
            )}

            {/* ===== CHAMPS COURSIER ===== */}
            {userType === 'coursier' && (
              <View style={styles.coursierSection}>
                <View style={styles.sectionDivider}>
                  <Text style={styles.sectionDividerText}>🏃 INFORMATIONS COURSIER</Text>
                </View>

                <Text style={styles.inputLabel}>Numéro CNI *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: CI0000000000"
                  placeholderTextColor="#999"
                  value={numeroCni}
                  onChangeText={setNumeroCni}
                  autoCapitalize="characters"
                />

                <TouchableOpacity style={styles.photoDocBtn} onPress={showCniOptions}>
                  {photoCni ? (
                    <Image source={{ uri: photoCni }} style={styles.photoDocPreview} />
                  ) : (
                    <Text style={styles.photoDocText}>📄 Ajouter la photo de la CNI *</Text>
                  )}
                  {photoCni && <Text style={styles.photoDocCheck}>✅</Text>}
                </TouchableOpacity>

                <Text style={styles.inputLabel}>Quartier (optionnel)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Ex: Cocody, Angré..."
                  placeholderTextColor="#999"
                  value={quartier}
                  onChangeText={setQuartier}
                />

                <Text style={styles.inputLabel}>Zone de préférence</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.zonesScroll}>
                  {ZONES.map((zone) => (
                    <TouchableOpacity
                      key={zone}
                      style={[styles.zoneChip, zoneCoursier === zone && styles.zoneChipSelected]}
                      onPress={() => setZoneCoursier(zoneCoursier === zone ? '' : zone)}
                    >
                      <Text style={[styles.zoneChipText, zoneCoursier === zone && styles.zoneChipTextSelected]}>
                        {zone}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* ===== CHAMPS LIVREUR ===== */}
            {userType === 'livreur' && (
              <View style={styles.livreurSection}>
                <View style={styles.sectionDivider}>
                  <Text style={styles.sectionDividerText}>🛵 INFORMATIONS LIVREUR</Text>
                </View>

                <Text style={styles.label}>Type de véhicule *</Text>
                <View style={styles.vehiculeGrid}>
                  {TYPES_VEHICULE.map((type) => (
                    <TouchableOpacity
                      key={type.id}
                      style={[styles.vehiculeCard, typeVehicule === type.id && styles.vehiculeCardSelected]}
                      onPress={() => setTypeVehicule(type.id)}
                    >
                      <Text style={styles.vehiculeIcon}>{type.icone}</Text>
                      <Text style={[styles.vehiculeText, typeVehicule === type.id && styles.vehiculeTextSelected]}>
                        {type.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput style={styles.input} placeholder="Couleur du véhicule * (ex: rouge)"
                  placeholderTextColor="#999" value={couleurVehicule} onChangeText={setCouleurVehicule} />

                <TextInput
                  style={[styles.input, typeVehicule === 'velo' && styles.inputDisabled]}
                  placeholder={typeVehicule === 'velo' ? "Non applicable pour les vélos" : "Matricule * (ex: AB-1234-CI)"}
                  placeholderTextColor={typeVehicule === 'velo' ? '#CCC' : '#999'}
                  value={typeVehicule === 'velo' ? '' : matricule}
                  onChangeText={setMatricule}
                  editable={typeVehicule !== 'velo'}
                  autoCapitalize="characters"
                />

                <TextInput style={styles.input} placeholder="Numéro CNI *"
                  placeholderTextColor="#999" value={numeroCni}
                  onChangeText={setNumeroCni} autoCapitalize="characters" />

                <TouchableOpacity style={styles.photoDocBtn} onPress={showCniOptions}>
                  {photoCni ? (
                    <Image source={{ uri: photoCni }} style={styles.photoDocPreview} />
                  ) : (
                    <Text style={styles.photoDocText}>📄 Ajouter la photo de la CNI *</Text>
                  )}
                  {photoCni && <Text style={styles.photoDocCheck}>✅</Text>}
                </TouchableOpacity>

                {isVehiculeMotorise && (
                  <>
                    <TextInput style={styles.input} placeholder="Numéro de permis *"
                      placeholderTextColor="#999" value={numeroPermis}
                      onChangeText={setNumeroPermis} autoCapitalize="characters" />

                    <TouchableOpacity style={styles.photoDocBtn} onPress={showPermisOptions}>
                      {photoPermis ? (
                        <Image source={{ uri: photoPermis }} style={styles.photoDocPreview} />
                      ) : (
                        <Text style={styles.photoDocText}>🪪 Ajouter la photo du permis *</Text>
                      )}
                      {photoPermis && <Text style={styles.photoDocCheck}>✅</Text>}
                    </TouchableOpacity>
                  </>
                )}

                <Text style={styles.label}>Zone préférée (optionnel)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.zonesScroll}>
                  {ZONES.map((zone) => (
                    <TouchableOpacity
                      key={zone}
                      style={[styles.zoneChip, zonePreferee === zone && styles.zoneChipSelected]}
                      onPress={() => setZonePreferee(zonePreferee === zone ? '' : zone)}
                    >
                      <Text style={[styles.zoneChipText, zonePreferee === zone && styles.zoneChipTextSelected]}>
                        {zone}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <TouchableOpacity
              style={[styles.registerButton, (!isFormValid || loading) && styles.registerButtonDisabled]}
              onPress={handleRegister}
              disabled={!isFormValid || loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.registerButtonText}>
                  {!photo ? 'Ajoutez une photo' :
                   !userType ? 'Choisissez un rôle' :
                   !passwordsMatch ? 'Mots de passe différents' :
                   !isFormValid ? 'Remplissez tous les champs' :
                   'Créer mon compte'}
                </Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity style={styles.loginLink} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLinkText}>
                Déjà un compte ? <Text style={styles.loginLinkBold}>Se connecter</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  scrollContainer: { flexGrow: 1, padding: 20, paddingTop: 10, paddingBottom: 20 },
  header: { alignItems: 'center', marginBottom: 10 },
  logo: { fontSize: 40, marginBottom: 3 },
  titre: { fontSize: 28, fontWeight: 'bold', color: '#2E7D32', letterSpacing: 2 },
  sousTitre: { fontSize: 14, color: '#666', marginTop: 3 },

  photoSection: { alignItems: 'center', marginBottom: 15 },
  photoContainer: { position: 'relative' },
  photo: { width: 90, height: 90, borderRadius: 45, borderWidth: 3, borderColor: '#2E7D32' },
  photoPlaceholder: {
    width: 90, height: 90, borderRadius: 45, backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#2E7D32', borderStyle: 'dashed',
  },
  photoPlaceholderText: { fontSize: 35 },
  editPhotoBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#FF8C42', width: 30, height: 30, borderRadius: 15,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: '#F9F6F0',
  },
  editPhotoBadgeText: { fontSize: 13 },
  photoHint: { marginTop: 8, fontSize: 12, color: '#666', fontWeight: '500' },

  label: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 8, marginTop: 8 },
  userTypeContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  userTypeCard: {
    flex: 1, backgroundColor: 'white', borderRadius: 12, padding: 10,
    marginHorizontal: 3, alignItems: 'center',
    borderWidth: 2, borderColor: '#E0E0E0',
  },
  userTypeCardSelected: { borderColor: '#FF8C42', backgroundColor: '#FFF3E0' },
  userTypeIcon: { fontSize: 22, marginBottom: 3 },
  userTypeText: { fontSize: 13, fontWeight: 'bold', color: '#333' },

  form: { marginTop: 5 },
  input: {
    backgroundColor: 'white', borderRadius: 10, padding: 11,
    marginBottom: 8, fontSize: 14, borderWidth: 1, borderColor: '#E0E0E0',
  },
  inputDisabled: { backgroundColor: '#F5F5F5', color: '#999' },
  inputLabel: { fontSize: 13, fontWeight: '600', color: '#333', marginBottom: 5, marginTop: 8 },
  passwordContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white',
    borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: '#E0E0E0',
  },
  passwordInput: { flex: 1, padding: 11, fontSize: 14 },
  eyeButton: { paddingHorizontal: 12, paddingVertical: 10 },
  eyeIcon: { fontSize: 18 },

  livreurSection: {
    marginTop: 15, padding: 15,
    backgroundColor: '#FFF9F5', borderRadius: 12,
    borderWidth: 1, borderColor: '#FFE0B2',
  },
  coursierSection: {
    marginTop: 15, padding: 15,
    backgroundColor: '#F0F7FF', borderRadius: 12,
    borderWidth: 1, borderColor: '#BBDEFB',
  },
  sectionDivider: { alignItems: 'center', marginBottom: 15 },
  sectionDividerText: {
    fontSize: 13, fontWeight: 'bold',
    color: '#FF8C42', letterSpacing: 1,
  },

  vehiculeGrid: {
    flexDirection: 'row', flexWrap: 'wrap',
    gap: 8, marginBottom: 10,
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

  photoDocBtn: {
    backgroundColor: 'white', borderRadius: 10, padding: 15,
    marginBottom: 8, borderWidth: 2, borderColor: '#FF8C42',
    borderStyle: 'dashed', alignItems: 'center',
    justifyContent: 'center', minHeight: 60, position: 'relative',
  },
  photoDocText: { fontSize: 14, color: '#FF8C42', fontWeight: '600' },
  photoDocPreview: { width: 200, height: 125, borderRadius: 8, resizeMode: 'cover' },
  photoDocCheck: { position: 'absolute', top: 5, right: 5, fontSize: 18 },

  zonesScroll: { marginBottom: 10 },
  zoneChip: {
    backgroundColor: 'white', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 7, marginRight: 8,
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  zoneChipSelected: { backgroundColor: '#FF8C42', borderColor: '#FF8C42' },
  zoneChipText: { fontSize: 12, color: '#666', fontWeight: '500' },
  zoneChipTextSelected: { color: 'white' },

  registerButton: {
    backgroundColor: '#2E7D32', borderRadius: 10, padding: 13,
    alignItems: 'center', marginBottom: 10, marginTop: 8,
  },
  registerButtonDisabled: { backgroundColor: '#A5D6A7' },
  registerButtonText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  loginLink: { alignItems: 'center', marginTop: 5 },
  loginLinkText: { fontSize: 13, color: '#666' },
  loginLinkBold: { color: '#2E7D32', fontWeight: 'bold' },

  errorText: {
    color: '#C62828', fontSize: 12,
    marginTop: -4, marginBottom: 8, marginLeft: 4, fontWeight: '500',
  },
  successText: {
    color: '#2E7D32', fontSize: 12,
    marginTop: -4, marginBottom: 8, marginLeft: 4, fontWeight: '500',
  },
});