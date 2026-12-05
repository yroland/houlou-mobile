import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, TextInput, Platform, ActivityIndicator 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useUser } from '../../context/UserContext';
import { useAuth } from '../../context/AuthContext';
import { supabaseFetch } from '../../context/SupabaseContext';
import { calculateDynamicDeliveryFee } from '../../utils/deliveryFeeService';

// --- Import conditionnel de la carte (UNIQUEMENT sur mobile) ---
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

export default function ConfirmationCommandeScreen({ navigation }: any) {
  const { items, getTotalPrice, getItemCount } = useCart();
  const { user } = useUser();
  const { user: authUser } = useAuth();
  const insets = useSafeAreaInsets();
  
  const [adresse, setAdresse] = useState('');
  const [telephone, setTelephone] = useState('');
  const [instructions, setInstructions] = useState('');
  const [modePaiement, setModePaiement] = useState('Livraison');
  const [fraisLivraison, setFraisLivraison] = useState(0);
  const [isCalculatingFee, setIsCalculatingFee] = useState(false);
  
  const [userLocation, setUserLocation] = useState(DEFAULT_LOCATION);
  const [isLoadingLocation, setIsLoadingLocation] = useState(Platform.OS !== 'web');
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATION);
  const [isReverseGeocoding, setIsReverseGeocoding] = useState(false);
  const mapRef = useRef<any>(null);

  const total = getTotalPrice();
  const totalGeneral = total + fraisLivraison;

   // ============ FONCTION DE CALCUL DYNAMIQUE (CORRIGÉE) ============
  const updateDeliveryFee = async (coords: { latitude: number; longitude: number }) => {
    if (!coords.latitude || !coords.longitude) {
      setFraisLivraison(0);
      return;
    }
    
    setIsCalculatingFee(true);
    // ✅ On passe les coordonnées GPS au lieu de l'adresse texte
    const fee = await calculateDynamicDeliveryFee(coords);
    setFraisLivraison(fee);
    setIsCalculatingFee(false);
  };

  // ============ PRÉ-REMPLIR TÉLÉPHONE + ADRESSE PAR DÉFAUT ============
  useEffect(() => {
    // Téléphone depuis le profil
    if (user?.telephone && !telephone) {
      setTelephone(user.telephone);
      console.log('📞 Téléphone pré-rempli:', user.telephone);
    }

    // Adresse par défaut depuis la table adresses
    const chargerAdresseParDefaut = async () => {
      try {
        const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';
        console.log('📍 Recherche adresse par défaut...');

        const data = await supabaseFetch(
          `adresses?select=libelle,adresse&user_id=eq.${userId}&par_defaut=eq.true&limit=1`
        );

        if (data && data.length > 0) {
          const adresseDefaut = data[0].adresse;
          console.log('✅ Adresse par défaut trouvée:', adresseDefaut);
          setAdresse(adresseDefaut);
          // ✅ Utilisation du calcul dynamique
          updateDeliveryFee(adresseDefaut);
        } else {
          console.log('ℹ️ Aucune adresse par défaut enregistrée');
        }
      } catch (err: any) {
        console.error('❌ Erreur chargement adresse:', err.message);
      }
    };

    if (!adresse) {
      chargerAdresseParDefaut();
    }
  }, [user, authUser]);

  // ============ REVERSE GEOCODING (GPS → Adresse) ============
  const reverseGeocode = async (latitude: number, longitude: number) => {
    try {
      setIsReverseGeocoding(true);
      console.log('🌍 Reverse geocoding pour:', latitude, longitude);

      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1&accept-language=fr`,
        {
          headers: {
            'User-Agent': 'HOULOU-App/1.0',
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log('✅ Adresse trouvée:', data.display_name);

      const addr = data.address || {};
      const parts = [];
      
      if (addr.road) parts.push(addr.road);
      if (addr.suburb) parts.push(addr.suburb);
      if (addr.city || addr.town || addr.village) {
        parts.push(addr.city || addr.town || addr.village);
      }

      const formattedAddress = parts.length > 0 
        ? parts.join(', ') 
        : data.display_name;

      return formattedAddress;
    } catch (err: any) {
      console.error('❌ Reverse geocoding échoué:', err.message);
      return `Position GPS (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
    } finally {
      setIsReverseGeocoding(false);
    }
  };
  
      // ============ FORWARD GEOCODING (Mapbox - Beaucoup plus précis) ============
  const searchAddressOnMap = async (text: string) => {
    try {
      console.log('🔍 Recherche Mapbox pour:', text);
      
      // ⚠️ REMPLACE CETTE CLÉ PAR TA CLÉ PUBLIQUE MAPBOX (celle qui commence par pk.)
     const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;
      
      // On ajoute "Abidjan" pour forcer la recherche dans ta zone géographique
      const query = encodeURIComponent(`${text}, Abidjan, Côte d'Ivoire`);
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${query}.json?access_token=${MAPBOX_TOKEN}&limit=1&country=CI`
      );

      const data = await response.json();

      if (data && data.features && data.features.length > 0) {
        // Mapbox renvoie les coordonnées dans cet ordre : [longitude, latitude]
        const [lon, lat] = data.features[0].center;

        const newCoords = {
          latitude: lat,
          longitude: lon,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        };

        console.log('✅ Adresse trouvée via Mapbox:', data.features[0].place_name);

        // On centre la carte sur la nouvelle adresse
        if (mapRef.current) {
          mapRef.current.animateToRegion(newCoords, 1000);
        }

        // On met à jour le marqueur et on recalcule les frais de livraison
        await updateLocationAndFee(newCoords, false); 
      } else {
        console.log('⚠️ Adresse introuvable sur Mapbox');
        // Optionnel : tu peux afficher un petit message au client
      }
    } catch (err) {
      console.error('❌ Erreur recherche adresse:', err);
    }
  };

  // ============ LOCALISATION AU DÉMARRAGE ============
  useEffect(() => {
    if (Platform.OS === 'web') {
      setIsLoadingLocation(false);
      return;
    }
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission refusée', 'Nous ne pouvons pas accéder à votre position');
          setIsLoadingLocation(false);
          return;
        }
        const location = await Location.getCurrentPositionAsync({});
        const { latitude, longitude } = location.coords;
        const newLocation = { ...DEFAULT_LOCATION, latitude, longitude };
        setUserLocation(newLocation);
        setSelectedLocation(newLocation);
        if (mapRef.current) mapRef.current.animateToRegion(newLocation, 1000);
      } catch (error) {
        console.error("Erreur de localisation:", error);
      } finally {
        setIsLoadingLocation(false);
      }
    })();
  }, []);
  // ====================================================

    // ============ MISE À JOUR POSITION + ADRESSE ============
  const updateLocationAndFee = async (coords: any, fetchAddress = true) => {
    setSelectedLocation(coords);

    // ✅ On calcule les frais instantanément avec la position exacte
    updateDeliveryFee(coords);

    if (fetchAddress) {
      const address = await reverseGeocode(coords.latitude, coords.longitude);
      if (address) {
        setAdresse(address);
      }
    }
  };

  const handleMapPress = (event: any) => {
    if (!event?.nativeEvent?.coordinate) return;
    const { coordinate } = event.nativeEvent;
    updateLocationAndFee({
      latitude: coordinate.latitude,
      longitude: coordinate.longitude,
      latitudeDelta: DEFAULT_LOCATION.latitudeDelta,
      longitudeDelta: DEFAULT_LOCATION.longitudeDelta,
    });
  };

  // ============ BOUTON "UTILISER MA POSITION ACTUELLE" ============
  const handleUseCurrentPosition = async () => {
    if (Platform.OS === 'web') {
      Alert.alert('Info', 'Fonctionnalité disponible sur mobile uniquement');
      return;
    }

    try {
      setIsLoadingLocation(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission refusée', 'Autorisez l\'accès à votre position');
        return;
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      };

      if (mapRef.current) {
        mapRef.current.animateToRegion(coords, 1000);
      }

      await updateLocationAndFee(coords, true);
      console.log('✅ Position actuelle utilisée');
    } catch (error) {
      console.error('Erreur position:', error);
      Alert.alert('Erreur', 'Impossible de récupérer votre position');
    } finally {
      setIsLoadingLocation(false);
    }
  };
  // ==============================================================
  
    // ✅ Utilisation du debounce pour chercher l'adresse en temps réel
  const handleAdresseChange = (text: string) => {
    setAdresse(text);

    // Si le texte est assez long, on lance la recherche
    if (text.length > 3) {
      if ((window as any).addressTimeout) {
        clearTimeout((window as any).addressTimeout);
      }
      (window as any).addressTimeout = setTimeout(() => {
        searchAddressOnMap(text);
      }, 1000); // Attend 1 seconde après la dernière frappe
    }
  };

  const handleConfirmerCommande = () => {
    if (!adresse.trim()) {
      Alert.alert('⚠️ Information', 'Veuillez saisir votre adresse de livraison');
      return;
    }
    if (!telephone.trim() || telephone.length < 10) {
      Alert.alert('⚠️ Information', 'Veuillez saisir un numéro de téléphone valide');
      return;
    }

    const generatedPin = Math.floor(1000 + Math.random() * 9000).toString();

    navigation.navigate('CommandeConfirmee', {
      adresse, 
      telephone, 
      total: totalGeneral,
      instructions,
      modePaiement,
      codeLivraison: generatedPin,
      // ✅ On transmet les coordonnées exactes à la commande
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
    });
  };

  const renderMap = () => {
    if (Platform.OS === 'web') {
      return (
        <View style={styles.webMapPlaceholder}>
          <Text style={styles.mapEmoji}>🗺️</Text>
          <Text style={styles.mapText}>Saisissez votre adresse ci-dessous</Text>
          <Text style={styles.mapSubText}>Entrez le nom de votre rue ou quartier</Text>
        </View>
      );
    }
    if (isLoadingLocation) {
      return (
        <View style={styles.mapPlaceholder}>
          <ActivityIndicator size="large" color="#FF8C42" />
          <Text style={styles.mapText}>Chargement de la carte...</Text>
        </View>
      );
    }
    if (!MapView) {
      return (
        <View style={styles.mapPlaceholder}>
          <Text style={styles.mapText}>Carte non disponible</Text>
        </View>
      );
    }
    return (
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={userLocation}
        showsUserLocation={true}
        showsMyLocationButton={false}
        onPress={handleMapPress}
      >
        <Marker
          coordinate={selectedLocation}
          title="📍 Position de livraison"
          description="Cliquez sur la carte pour ajuster"
          pinColor="#FF8C42"
          draggable
          onDragEnd={async (e: any) => {
            if (!e?.nativeEvent?.coordinate) return;
            const { coordinate } = e.nativeEvent;
            await updateLocationAndFee({
              latitude: coordinate.latitude,
              longitude: coordinate.longitude,
              latitudeDelta: DEFAULT_LOCATION.latitudeDelta,
              longitudeDelta: DEFAULT_LOCATION.longitudeDelta,
            });
          }}
        />
      </MapView>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Confirmation</Text>
        <View style={styles.badgeContainer}>
          <Text style={styles.badgeCount}>{getItemCount()}</Text>
        </View>
      </View>

      {/* ====== CONTENU SCROLLABLE ====== */}
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 }
        ]}
        showsVerticalScrollIndicator={true}
      >
        {/* Résumé commande */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛒 Résumé de la commande</Text>
          
          {items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <Text style={styles.itemName}>{item.name} x{item.quantity}</Text>
              <Text style={styles.itemPrice}>
                {(parseInt(item.price.replace(/[^0-9]/g, '')) * item.quantity).toLocaleString()} FCFA
              </Text>
            </View>
          ))}
          
          <View style={styles.divider} />
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Sous-total</Text>
            <Text style={styles.totalValue}>{total.toLocaleString()} FCFA</Text>
          </View>
          
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Livraison</Text>
            <Text style={styles.totalValue}>
              {isCalculatingFee ? (
                'Calcul en cours...'
              ) : !adresse.trim() ? (
                'À déterminer'
              ) : total >= 20000 ? (
                'OFFERTE 🎉'
              ) : (
                fraisLivraison.toLocaleString() + ' FCFA'
              )}
            </Text>
          </View>
          
          {total >= 20000 && adresse.trim() && (
            <View style={styles.promoRow}>
              <Text style={styles.promoLabel}>🎉 Livraison offerte !</Text>
              <Text style={styles.promoValue}>-{fraisLivraison.toLocaleString()} FCFA</Text>
            </View>
          )}
          
          <View style={styles.divider} />
          
          <View style={[styles.totalRow, styles.grandTotal]}>
            <Text style={styles.grandTotalLabel}>Total</Text>
            <Text style={styles.grandTotalValue}>
              {!adresse.trim() ? total.toLocaleString() + ' FCFA' :
               total >= 20000 ? total.toLocaleString() + ' FCFA' :
               totalGeneral.toLocaleString() + ' FCFA'}
            </Text>
          </View>
        </View>

        {/* Carte */}
        <View style={styles.mapSection}>
          <Text style={styles.sectionTitle}>🗺️ Choisissez votre position</Text>
          {renderMap()}
          
          <Text style={styles.mapHelper}>
            {Platform.OS === 'web' 
              ? '📍 Saisissez votre adresse ci-dessous' 
              : '📍 Appuyez sur la carte ou déplacez le marqueur'}
          </Text>

          {/* Bouton "Utiliser ma position actuelle" */}
          {Platform.OS !== 'web' && (
            <TouchableOpacity 
              style={styles.currentPositionBtn}
              onPress={handleUseCurrentPosition}
              disabled={isLoadingLocation || isReverseGeocoding}
            >
              {isLoadingLocation || isReverseGeocoding ? (
                <ActivityIndicator size="small" color="#2E7D32" />
              ) : (
                <Text style={styles.currentPositionBtnText}>
                  🔄 Utiliser ma position actuelle
                </Text>
              )}
            </TouchableOpacity>
          )}

          {isReverseGeocoding && (
            <Text style={styles.geocodingText}>
              🔍 Recherche de l'adresse...
            </Text>
          )}
        </View>

        {/* Adresse */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Adresse de livraison</Text>
          
          <Text style={styles.inputLabel}>Adresse *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Cocody, Rue 12, Résidence XYZ"
            placeholderTextColor="#999"
            value={adresse}
            onChangeText={handleAdresseChange}
            multiline={false}
          />

          <Text style={styles.inputLabel}>📞 Téléphone *</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: 0700000000"
            placeholderTextColor="#999"
            value={telephone}
            onChangeText={(text) => setTelephone(text.replace(/[^0-9]/g, ''))}
            keyboardType="phone-pad"
            maxLength={10}
          />

          <Text style={styles.inputLabel}>📝 Repère pour le livreur</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Ex: Portail bleu, 2ème étage, à côté de la pharmacie..."
            placeholderTextColor="#999"
            value={instructions}
            onChangeText={setInstructions}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Paiement */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💳 Mode de paiement</Text>
          
          <TouchableOpacity 
            style={[styles.paymentOption, modePaiement === 'Livraison' && styles.paymentOptionSelected]}
            onPress={() => setModePaiement('Livraison')}
          >
            <Text style={styles.paymentIcon}>💵</Text>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentName}>Paiement à la livraison</Text>
              <Text style={styles.paymentDesc}>Payer en espèces à la réception</Text>
            </View>
            {modePaiement === 'Livraison' && <Text style={styles.paymentCheck}>✅</Text>}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.paymentOption, modePaiement === 'MobileMoney' && styles.paymentOptionSelected]}
            onPress={() => setModePaiement('MobileMoney')}
          >
            <Text style={styles.paymentIcon}>📱</Text>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentName}>Mobile Money</Text>
              <Text style={styles.paymentDesc}>Orange Money / MTN MoMo</Text>
            </View>
            {modePaiement === 'MobileMoney' && <Text style={styles.paymentCheck}>✅</Text>}
          </TouchableOpacity>
        </View>

        {/* Boutons */}
        <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirmerCommande}>
          <Text style={styles.confirmBtnText}>✅ Confirmer la commande</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backBtnText}>← Retour au panier</Text>
        </TouchableOpacity>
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
  backButton: { fontSize: 28, color: 'white', fontWeight: '500' },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  badgeContainer: { backgroundColor: '#FF8C42', borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  badgeCount: { color: 'white', fontSize: 14, fontWeight: 'bold' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  section: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 },
  itemName: { fontSize: 14, color: '#333', flex: 1 },
  itemPrice: { fontSize: 14, color: '#2E7D32', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 10 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  totalLabel: { fontSize: 14, color: '#666' },
  totalValue: { fontSize: 14, fontWeight: '500', color: '#333' },
  promoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4 },
  promoLabel: { fontSize: 14, color: '#2E7D32', fontWeight: '600' },
  promoValue: { fontSize: 14, color: '#FF8C42', fontWeight: '600' },
  grandTotal: { paddingTop: 10 },
  grandTotalLabel: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  grandTotalValue: { fontSize: 20, fontWeight: 'bold', color: '#2E7D32' },

  mapSection: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  map: { width: '100%', height: 200, borderRadius: 12 },
  mapPlaceholder: {
    width: '100%', height: 200, borderRadius: 12, backgroundColor: '#F5F5F5',
    justifyContent: 'center', alignItems: 'center',
  },
  mapText: { marginTop: 8, fontSize: 14, color: '#666' },
  mapHelper: { fontSize: 12, color: '#999', textAlign: 'center', marginTop: 8 },
  webMapPlaceholder: {
    width: '100%', height: 150, borderRadius: 12, backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center', padding: 20,
  },
  mapEmoji: { fontSize: 40, marginBottom: 8 },
  mapSubText: { fontSize: 12, color: '#999', textAlign: 'center', marginTop: 4 },

  // Bouton "Position actuelle"
  currentPositionBtn: {
    backgroundColor: '#E8F5E9',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#2E7D32',
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 44,
  },
  currentPositionBtnText: {
    color: '#2E7D32',
    fontSize: 14,
    fontWeight: '600',
  },
  geocodingText: {
    textAlign: 'center',
    color: '#FF8C42',
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 8,
  },

  inputLabel: { fontSize: 14, fontWeight: '500', color: '#333', marginBottom: 5, marginTop: 10 },
  input: {
    backgroundColor: '#F5F5F5', borderRadius: 10, padding: 12, fontSize: 14,
    color: '#333', borderWidth: 1, borderColor: '#E0E0E0',
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },

  paymentOption: {
    flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 10,
    borderWidth: 1, borderColor: '#E0E0E0', marginBottom: 10,
  },
  paymentOptionSelected: { borderColor: '#FF8C42', backgroundColor: '#FFF3E0' },
  paymentIcon: { fontSize: 24, marginRight: 12 },
  paymentInfo: { flex: 1 },
  paymentName: { fontSize: 14, fontWeight: '500', color: '#333' },
  paymentDesc: { fontSize: 12, color: '#999' },
  paymentCheck: { fontSize: 18 },

  confirmBtn: {
    backgroundColor: '#FF8C42', padding: 15, borderRadius: 12,
    alignItems: 'center', marginBottom: 10, marginTop: 5,
  },
  confirmBtnText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  backBtn: {
    backgroundColor: 'white', padding: 15, borderRadius: 12, alignItems: 'center',
    borderWidth: 1, borderColor: '#E0E0E0', marginBottom: 10,
  },
  backBtnText: { color: '#666', fontSize: 16, fontWeight: '500' },
});