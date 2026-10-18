import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, Linking, ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useLivreur } from '../../context/LivreurContext';
import { useToast } from '../../components/Toast';
import { supabaseFetch } from '../../context/SupabaseContext';
import AnimatedPressable from '../../components/AnimatedPressable';
import { lightHaptic } from '../../utils/haptics';
import { getRoute, calculateDistance, RouteCoordinate } from '../../utils/mapboxService';

let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;
let Location: any = null;

if (Platform.OS !== 'web') {
  MapView = require('react-native-maps').default;
  Marker = require('react-native-maps').Marker;
  Polyline = require('react-native-maps').Polyline;
  Location = require('expo-location');
}

const DEFAULT_LOCATION = {
  latitude: 5.359952,
  longitude: -4.008256,
  latitudeDelta: 0.02,
  longitudeDelta: 0.02,
};

const DISTANCE_MAX_VALIDATION = 500;

const CLIENT_POSITION: RouteCoordinate = {
  latitude: 5.3620,
  longitude: -4.0100,
};

export default function LivreurTrackingScreen({ navigation }: any) {
  const { livreur, stats, updateOrderStatus, reloadLivreur, loadCurrentOrder } = useLivreur();
  const { showToast } = useToast();
  const mapRef = useRef<any>(null);

  const currentOrder = stats.currentOrder;
  const [currentPosition, setCurrentPosition] = useState(DEFAULT_LOCATION);
  const [routeCoordinates, setRouteCoordinates] = useState<RouteCoordinate[]>([]);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [distanceToClient, setDistanceToClient] = useState<number | null>(null);
  const [isNearClient, setIsNearClient] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (currentOrder?.status === 'en_livraison') {
      setHasStarted(true);
    }
  }, [currentOrder?.status]);

  // ============ ENVOYER LA POSITION AU SERVEUR ============
  const envoyerPosition = async (pos: { latitude: number; longitude: number }) => {
    if (!currentOrder?.id || !livreur?.user_id) return;

    try {
      // ✅ On vérifie d'abord si une position existe pour cette commande
const existing = await supabaseFetch(
  `positions_livreur?select=id&commande_id=eq.${currentOrder.id}&limit=1`
);

if (existing && existing.length > 0) {
  // ✅ Mise à jour de la position existante
  await supabaseFetch(`positions_livreur?id=eq.${existing[0].id}`, {
    method: 'PATCH',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({
      latitude: pos.latitude,
      longitude: pos.longitude,
      updated_at: new Date().toISOString(),
    }),
  });
} else {
  // ✅ Création d'une nouvelle position
  await supabaseFetch('positions_livreur', {
    method: 'POST',
    headers: { 'Prefer': 'return=minimal' },
    body: JSON.stringify({
      livreur_id: livreur.user_id,
      commande_id: currentOrder.id,
      latitude: pos.latitude,
      longitude: pos.longitude,
      updated_at: new Date().toISOString(),
    }),
  });
}
      console.log('📍 Position envoyée:', pos.latitude.toFixed(4), pos.longitude.toFixed(4));
    } catch (err: any) {
      // Table peut-être pas encore créée
      console.log('ℹ️ Envoi position impossible:', err.message);
    }
  };

  // ============ CALCUL ITINÉRAIRE ============
  const calculerItineraire = async (position: RouteCoordinate) => {
    setLoadingRoute(true);
    const route = await getRoute(position, CLIENT_POSITION);
    setLoadingRoute(false);

    if (route) {
      setRouteCoordinates(route.coordinates);
      setRouteInfo({
        distance: route.distanceText,
        duration: route.durationText,
      });
      const dist = calculateDistance(position, CLIENT_POSITION);
      setDistanceToClient(Math.round(dist));
      setIsNearClient(dist <= DISTANCE_MAX_VALIDATION);
    } else {
      const dist = calculateDistance(position, CLIENT_POSITION);
      setDistanceToClient(Math.round(dist));
      setIsNearClient(dist <= DISTANCE_MAX_VALIDATION);
      setRouteInfo({
        distance: `${(dist / 1000).toFixed(1)} km`,
        duration: `${Math.round(dist / 200)} min`,
      });
    }
  };

  // ============ SUIVI GPS ============
  useEffect(() => {
    if (Platform.OS === 'web') return;

    let subscription: any = null;

    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') return;

        const loc = await Location.getCurrentPositionAsync({});
        const pos: RouteCoordinate = {
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        };
        setCurrentPosition({ ...pos, latitudeDelta: 0.02, longitudeDelta: 0.02 });

        // ✅ Envoyer la position initiale
        await envoyerPosition(pos);
        await calculerItineraire(pos);

        if (mapRef.current) {
          mapRef.current.animateToRegion({
            ...pos, latitudeDelta: 0.02, longitudeDelta: 0.02,
          }, 1000);
        }

        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 30 },
          async (newLoc: any) => {
            const newPos: RouteCoordinate = {
              latitude: newLoc.coords.latitude,
              longitude: newLoc.coords.longitude,
            };
            setCurrentPosition({ ...newPos, latitudeDelta: 0.02, longitudeDelta: 0.02 });

            // ✅ Envoyer la nouvelle position
            await envoyerPosition(newPos);
            await calculerItineraire(newPos);
          }
        );
      } catch (err) {
        console.error('❌ Erreur GPS:', err);
      }
    })();

    return () => {
      if (subscription) subscription.remove();
    };
  }, [currentOrder?.id, livreur?.user_id]);

  // ============ APPEL CLIENT ============
  const handleCallClient = () => {
    if (!currentOrder?.telephone) {
      showToast('Numéro indisponible', 'error');
      return;
    }
    lightHaptic();
    Linking.openURL(`tel:${currentOrder.telephone}`);
  };

  // ============ DÉMARRER LA COURSE ============
  const handleStart = async () => {
    if (!currentOrder) return;
    lightHaptic();

    Alert.alert(
      '🚀 Démarrer la course ?',
      'Vous allez commencer la livraison vers le client.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: '🚀 Démarrer',
          onPress: async () => {
            setUpdating(true);
            try {
              await supabaseFetch(`commandes?id=eq.${currentOrder.id}`, {
                method: 'PATCH',
                headers: { 'Prefer': 'return=minimal' },
                body: JSON.stringify({ status: 'en_livraison' }),
              });
              await loadCurrentOrder();
              setHasStarted(true);
              showToast('🚀 Course démarrée ! Bonne route !', 'success');
            } catch (err: any) {
              console.error('❌ Erreur démarrage:', err.message);
              showToast('Erreur', 'error');
            } finally {
              setUpdating(false);
            }
          },
        },
      ]
    );
  };

  // ============ MARQUER LIVRÉ ============
  const handleMarkDelivered = () => {
    lightHaptic();

    if (Platform.OS !== 'web' && !isNearClient) {
      Alert.alert(
        '📍 Trop loin du client',
        `Vous devez être à moins de ${DISTANCE_MAX_VALIDATION}m.\n\nDistance actuelle : ${distanceToClient}m.`,
      );
      return;
    }

    Alert.alert(
      '✅ Confirmer la livraison',
      'La commande a-t-elle bien été livrée ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Confirmer',
          onPress: async () => {
            if (!currentOrder) return;
            setUpdating(true);
            try {
              await supabaseFetch(`commandes?id=eq.${currentOrder.id}`, {
                method: 'PATCH',
                headers: { 'Prefer': 'return=minimal' },
                body: JSON.stringify({ status: 'livré' }),
              });
              await updateOrderStatus(currentOrder.id, 'livré');
              await reloadLivreur();
              showToast('✅ Livraison confirmée !', 'success');
              navigation.navigate('LivreurDashboard');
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

  if (!currentOrder) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar style="light" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Suivi de course</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>🛵</Text>
          <Text style={styles.emptyText}>Aucune course en cours</Text>
        </View>
      </SafeAreaView>
    );
  }

  const distanceText = distanceToClient !== null ? `${distanceToClient} m` : '...';

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>
          {hasStarted ? 'Livraison en cours' : 'Nouvelle course'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* CARTE */}
        {Platform.OS !== 'web' && MapView ? (
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={currentPosition}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              <Marker
                coordinate={CLIENT_POSITION}
                title="🏠 Client"
                description={currentOrder.adresse}
                pinColor="#2E7D32"
              />
              {Polyline && routeCoordinates.length > 0 && (
                <Polyline
                  coordinates={routeCoordinates}
                  strokeColor="#FF8C42"
                  strokeWidth={4}
                />
              )}
            </MapView>

            <View style={styles.mapBadge}>
              <Text style={styles.mapBadgeText}>🗺️ Carte V1</Text>
            </View>

            {loadingRoute && (
              <View style={styles.loadingRouteBadge}>
                <ActivityIndicator size="small" color="#FF8C42" />
                <Text style={styles.loadingRouteText}>Calcul...</Text>
              </View>
            )}

            <View style={[
              styles.infoBadge,
              isNearClient && styles.infoBadgeSuccess,
            ]}>
              <View style={styles.infoBadgeRow}>
                <Text style={styles.infoBadgeText}>
                  📏 Client : {distanceText} {isNearClient ? '✅' : '🔒'}
                </Text>
              </View>
              {routeInfo && (
                <View style={styles.infoBadgeRow}>
                  <Text style={styles.infoBadgeText}>
                    🛣️ {routeInfo.distance} • ⏱️ {routeInfo.duration}
                  </Text>
                </View>
              )}
            </View>
          </View>
        ) : (
          <View style={styles.mapPlaceholder}>
            <Text style={styles.mapEmoji}>🗺️</Text>
            <Text style={styles.mapText}>Carte (mobile uniquement)</Text>
          </View>
        )}

        {/* STATUT */}
        <View style={styles.statusContainer}>
          <Text style={styles.statusTitle}>📊 Progression</Text>
          <View style={styles.statusStep}>
            <Text style={styles.stepDot}>✅</Text>
            <Text style={styles.stepTextActive}>Ramassage effectué</Text>
          </View>
          <View style={styles.statusStep}>
            <Text style={styles.stepDot}>{hasStarted ? '✅' : '⏳'}</Text>
            <Text style={hasStarted ? styles.stepTextActive : styles.stepText}>
              En cours de livraison
            </Text>
          </View>
          <View style={styles.statusStep}>
            <Text style={styles.stepDot}>⬜</Text>
            <Text style={styles.stepText}>Livré</Text>
          </View>
        </View>

        {/* ACTIONS */}
        <View style={styles.actionsContainer}>
          {!hasStarted && (
            <AnimatedPressable
              onPress={handleStart}
              style={[styles.actionBtn, styles.actionBtnStart]}
              disabled={updating}
            >
              {updating ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={styles.actionBtnText}>🚀 Démarrer la course</Text>
              )}
            </AnimatedPressable>
          )}

          {hasStarted && (
            <AnimatedPressable
              onPress={handleMarkDelivered}
              style={[
                styles.actionBtn,
                styles.actionBtnSuccess,
                Platform.OS !== 'web' && !isNearClient && styles.actionBtnDisabled,
              ]}
              disabled={updating || (Platform.OS !== 'web' && !isNearClient)}
            >
              {updating ? (
                <ActivityIndicator color="white" size="small" />
              ) : (
                <Text style={[
                  styles.actionBtnText,
                  Platform.OS !== 'web' && !isNearClient && styles.actionBtnTextDisabled,
                ]}>
                  {Platform.OS !== 'web' && !isNearClient
                    ? '🔒 Rapprochez-vous du client'
                    : '✅ Marquer comme livré'}
                </Text>
              )}
            </AnimatedPressable>
          )}

          <AnimatedPressable
            onPress={handleCallClient}
            style={[styles.actionBtn, styles.actionBtnWarning]}
          >
            <Text style={styles.actionBtnText}>📞 Contacter le client</Text>
          </AnimatedPressable>
        </View>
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
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyEmoji: { fontSize: 70, marginBottom: 15 },
  emptyText: { fontSize: 16, color: '#666' },
  mapContainer: { margin: 15, borderRadius: 15, overflow: 'hidden' },
  map: { width: '100%', height: 280 },
  mapBadge: {
    position: 'absolute', top: 10, left: 10,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 3, elevation: 2,
  },
  mapBadgeText: { fontSize: 10, color: '#666', fontWeight: '600' },
  loadingRouteBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: 'white', borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 6,
    flexDirection: 'row', alignItems: 'center', gap: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15, shadowRadius: 4, elevation: 3,
  },
  loadingRouteText: { fontSize: 11, color: '#FF8C42', fontWeight: '600' },
  infoBadge: { backgroundColor: '#FFEBEE', paddingVertical: 10, paddingHorizontal: 15 },
  infoBadgeSuccess: { backgroundColor: '#E8F5E9' },
  infoBadgeRow: { marginVertical: 2 },
  infoBadgeText: { fontSize: 13, color: '#333', fontWeight: '600', textAlign: 'center' },
  mapPlaceholder: { margin: 15, padding: 40, backgroundColor: '#E8F5E9', borderRadius: 15, alignItems: 'center' },
  mapEmoji: { fontSize: 50, marginBottom: 10 },
  mapText: { fontSize: 14, color: '#666' },
  statusContainer: { backgroundColor: 'white', borderRadius: 15, padding: 15, marginHorizontal: 15, marginBottom: 15 },
  statusTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  statusStep: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  stepDot: { fontSize: 20, marginRight: 10 },
  stepText: { fontSize: 14, color: '#999' },
  stepTextActive: { fontSize: 14, color: '#2E7D32', fontWeight: '600' },
  actionsContainer: { marginHorizontal: 15 },
  actionBtn: {
    padding: 15, borderRadius: 12, alignItems: 'center',
    marginBottom: 10, minHeight: 48, justifyContent: 'center',
  },
  actionBtnStart: { backgroundColor: '#2196F3' },
  actionBtnSuccess: { backgroundColor: '#4CAF50' },
  actionBtnWarning: { backgroundColor: '#FF8C42' },
  actionBtnDisabled: { backgroundColor: '#E0E0E0' },
  actionBtnText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  actionBtnTextDisabled: { color: '#999' },
});