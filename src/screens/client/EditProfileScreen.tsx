import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  TextInput, Alert, Image 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useUser } from '../../context/UserContext';

export default function EditProfileScreen({ navigation }: any) {
  const { user, updateUser } = useUser();
  const [nom, setNom] = useState(user.nom);
  const [email, setEmail] = useState(user.email);
  const [telephone, setTelephone] = useState(user.telephone);
  const [photo, setPhoto] = useState(user.photo);

  // Choisir une photo depuis la galerie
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
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0].uri) {
        setPhoto(result.assets[0].uri);
        Alert.alert('✅ Succès', 'Photo sélectionnée ! Appuyez sur Enregistrer');
      }
    } catch (error) {
      console.error('Erreur galerie:', error);
      Alert.alert('Erreur', 'Impossible d\'ouvrir la galerie');
    }
  };

  // Prendre un selfie
  const takeSelfie = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à la caméra');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        cameraType: ImagePicker.CameraType.front,
      });

      if (!result.canceled && result.assets[0].uri) {
        setPhoto(result.assets[0].uri);
        Alert.alert('✅ Succès', 'Photo prise ! Appuyez sur Enregistrer');
      }
    } catch (error) {
      console.error('Erreur caméra:', error);
      Alert.alert('Erreur', 'Impossible d\'ouvrir la caméra');
    }
  };

  // Afficher les options de photo
  const showPhotoOptions = () => {
    Alert.alert(
      '📸 Photo de profil',
      'Choisissez une option',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: '📷 Prendre un selfie', onPress: takeSelfie },
        { text: '🖼️ Choisir dans la galerie', onPress: pickImage },
      ]
    );
  };

  // Sauvegarder les modifications
  const handleSave = async () => {
    if (!nom.trim()) {
      Alert.alert('Erreur', 'Le nom est obligatoire');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Erreur', 'L\'email est obligatoire');
      return;
    }
    if (!telephone.trim()) {
      Alert.alert('Erreur', 'Le téléphone est obligatoire');
      return;
    }

    await updateUser({ nom, email, telephone, photo: photo || null });
    Alert.alert('✅ Succès', 'Profil mis à jour avec succès', [
      { text: 'OK', onPress: () => navigation.goBack() }
    ]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Modifier le profil</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollContent}>
        
        {/* Photo de profil */}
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
          <Text style={styles.photoHint}>Appuyez pour changer la photo</Text>
        </View>

        {/* Formulaire */}
        <View style={styles.form}>
          <Text style={styles.inputLabel}>Nom complet *</Text>
          <TextInput
            style={styles.input}
            placeholder="Votre nom"
            placeholderTextColor="#999"
            value={nom}
            onChangeText={setNom}
          />

          <Text style={styles.inputLabel}>Email *</Text>
          <TextInput
            style={styles.input}
            placeholder="Votre email"
            placeholderTextColor="#999"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.inputLabel}>Téléphone *</Text>
<TextInput
  style={styles.input}
  placeholder="Votre téléphone"
  placeholderTextColor="#999"
  value={telephone}
  onChangeText={(text) => setTelephone(text.replace(/[^0-9]/g, ''))}
  keyboardType="phone-pad"
  maxLength={10}
/>

{/* ✅ NOUVEAU : Bouton Gérer mes adresses */}
<TouchableOpacity 
  style={styles.manageAddressBtn}
  onPress={() => navigation.navigate('Adresses')}
>
  <Text style={styles.manageAddressIcon}>📍</Text>
  <View style={{ flex: 1 }}>
    <Text style={styles.manageAddressTitle}>Mes adresses de livraison</Text>
    <Text style={styles.manageAddressSub}>Gérer mes lieux de livraison</Text>
  </View>
  <Text style={styles.manageAddressArrow}>→</Text>
</TouchableOpacity>
</View>

        {/* Boutons */}
        <TouchableOpacity 
          style={styles.saveButton}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>✅ Enregistrer</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.cancelButtonText}>Annuler</Text>
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6F0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  backButton: {
    fontSize: 28,
    color: 'white',
    fontWeight: '500',
  },
  titre: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  placeholder: {
    width: 28,
  },
  scrollContent: {
    padding: 20,
  },
  photoSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  photoContainer: {
    position: 'relative',
  },
  photo: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: '#2E7D32',
  },
  photoPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#2E7D32',
  },
  photoPlaceholderText: {
    fontSize: 40,
  },
  editPhotoBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#FF8C42',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#F9F6F0',
  },
  editPhotoBadgeText: {
    fontSize: 16,
  },
  photoHint: {
    marginTop: 10,
    fontSize: 12,
    color: '#999',
  },
  form: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginTop: 15,
  },
  input: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  saveButton: {
    backgroundColor: '#2E7D32',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '500',
  },
  manageAddressBtn: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#FFF3E0',
  borderRadius: 12,
  padding: 15,
  marginTop: 15,
  borderWidth: 1,
  borderColor: '#FF8C42',
},
manageAddressIcon: { fontSize: 24, marginRight: 12 },
manageAddressTitle: {
  fontSize: 15, fontWeight: '600', color: '#333',
},
manageAddressSub: {
  fontSize: 12, color: '#999', marginTop: 2,
},
manageAddressArrow: {
  fontSize: 20, color: '#FF8C42', fontWeight: 'bold',
},
});