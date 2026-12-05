import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Linking, RefreshControl, Platform, Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { supabaseFetch } from '../../context/SupabaseContext';
import { useToast } from '../../components/Toast';
import { lightHaptic } from '../../utils/haptics';
// ✅ IMPORT AJOUTÉ ICI
import { getRoute, RouteCoordinate } from '../../utils/mapboxService';

let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;

if (Platform.OS !== 'web') {
  MapView = require('react-native-maps').default;
  Marker = require('react-native-maps').Marker;
  Polyline = require('react-native-maps').Polyline;
}

const CLIENT_POSITION = { latitude: 5.3620, longitude: -4.0100 };

const POLLING_INTERVAL = 10000;

export default function SuiviCommandeScreen({ navigation, route }: any) {
  const { commandeId } = route.params || {};
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const mapRef = useRef<any>(null);

  const [commande, setCommande] = useState<any>(null);
  const [livreur, setLivreur] = useState<any>(null);
  const [livreurPosition, setLivreurPosition] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ✅ Nouveaux états pour l'itinéraire
  const [routeCoordinates, setRouteCoordinates] = useState<RouteCoordinate[]>([]);
  const [routeDuration, setRouteDuration] = useState<string | null>(null);

  // ============ CHARGEMENT COMMANDE ============
  const loadCommande = useCallback(async () => {
    try {
      console.log('📦 Chargement commande:', commandeId);
      const data = await supabaseFetch(
        `commandes?select=*&id=eq.${commandeId}`
      );

      if (data && data.length > 0) {
        setCommande(data[0]);
        console.log('✅ Commande status:', data[0].status);

        if (data[0].livreur_id) {
          const livreurData = await supabaseFetch(
            `livreurs?select=*&user_id=eq.${data[0].livreur_id}`
          );
          if (livreurData && livreurData.length > 0) {
            setLivreur(livreurData[0]);
          }
        }
      }
    } catch (err: any) {
      console.error('❌ Erreur commande:', err.message);
    } finally {
      setLoading(false);
    }
  }, [commandeId]);

  // ============ CHARGEMENT POSITION LIVREUR ============
  const loadLivreurPosition = useCallback(async () => {
    if (!commandeId) return;
    try {
      const data = await supabaseFetch(
        `positions_livreur?select=*&commande_id=eq.${commandeId}&order=updated_at.desc&limit=1`
      );
      if (data && data.length > 0) {
        const pos = {
          latitude: Number(data[0].latitude),
          longitude: Number(data[0].longitude),
        };
        setLivreurPosition(pos);
        console.log('📍 Position livreur:', pos.latitude, pos.longitude);

        if (mapRef.current) {
          mapRef.current.animateToRegion({
            ...pos,
            latitudeDelta: 0.02,
            longitudeDelta: 0.02,
          }, 1000);
        }
      } else {
        console.log('ℹ️ Aucune position livreur en BDD');
      }
    } catch (err: any) {
      console.log('ℹ️ Position livreur non disponible:', err.message);
    }
  }, [commandeId]);

  // ============ INITIALISATION + POLLING ============
  useEffect(() => {
    loadCommande();
    loadLivreurPosition();

    const interval = setInterval(() => {
      loadCommande();
      loadLivreurPosition();
    }, POLLING_INTERVAL);

    return () => clearInterval(interval);
  }, [loadCommande, loadLivreurPosition]);

  // ============ CALCUL DE L'ITINÉRAIRE ============
  useEffect(() => {
    const fetchRoute = async () => {
      if (livreurPosition && Platform.OS !== 'web') {
        const route = await getRoute(livreurPosition, CLIENT_POSITION);
        if (route) {
          setRouteCoordinates(route.coordinates);
          setRouteDuration(route.durationText);
        }
      }
    };
    fetchRoute();
  }, [livreurPosition]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCommande();
    await loadLivreurPosition();
    setRefreshing(false);
  };

  // ============ APPEL LIVREUR ============
  const handleCallLivreur = () => {
    if (!livreur?.telephone) {
      showToast('Numéro indisponible', 'error');
      return;
    }
    lightHaptic();
    Linking.openURL(`tel:${livreur.telephone}`);
  };

  // ============ STATUT DE LA TIMELINE ============
  const getStepStatus = (step: 'confirmee' | 'en_cours' | 'en_livraison' | 'livre') => {
    const status = commande?.status;

    const statusOrder: any = {
      'en_attente': 0,
      'confirmee': 1,
      'en_cours': 2,
      'en_livraison': 3,
      'livré': 4,
    };

    const stepOrder: any = {
      'confirmee': 0,
      'en_cours': 1,
      'en_livraison': 2,
      'livre': 3,
    };

    const currentStatus = statusOrder[status] ?? 0;
    const stepStatus = stepOrder[step] ?? 0;

    if (currentStatus > stepStatus) return 'done';
    if (currentStatus === stepStatus) return 'current';
    return 'pending';
  };

  // ============ LOADING ============
  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Suivi</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
        </View>
      </View>
    );
  }

  if (!commande) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Suivi</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyEmoji}>⚠️</Text>
          <Text style={styles.emptyText}>Commande introuvable</Text>
        </View>
      </View>
    );
  }

  const hasLivreur = !!commande.livreur_id;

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
        <Text style={styles.titre}>
          Suivi N°{commande.reference || commande.id}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollContent}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 20 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* CARTE */}
        {hasLivreur && Platform.OS !== 'web' && MapView && (
          <View style={styles.mapContainer}>
            <MapView
              ref={mapRef}
              style={styles.map}
              initialRegion={{
                latitude: livreurPosition?.latitude || CLIENT_POSITION.latitude,
                longitude: livreurPosition?.longitude || CLIENT_POSITION.longitude,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
              showsUserLocation={true}
              showsMyLocationButton={true}
            >
              {livreurPosition && (
                <Marker
                  coordinate={livreurPosition}
                  title="🛵 Votre livreur"
                  description={livreur?.nom || 'Livreur'}
                  pinColor="#FF8C42"
                />
              )}
              <Marker
                coordinate={CLIENT_POSITION}
                title="🏠 Vous"
                description={commande.adresse}
                pinColor="#2E7D32"
              />
              
              {/* ✅ TRACÉ DE L'ITINÉRAIRE */}
              {Polyline && routeCoordinates.length > 0 && (
                <Polyline
                  coordinates={routeCoordinates}
                  strokeColor="#2196F3"
                  strokeWidth={5}
                />
              )}
            </MapView>

            <View style={styles.liveBadge}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>
                {routeDuration 
                  ? `Arrivée dans ${routeDuration}` 
                  : (livreurPosition ? 'Suivi en direct' : 'En attente du livreur')}
              </Text>
            </View>
          </View>
        )}

        {/* ✅ ENCART CODE DE LIVRAISON */}
        {commande.code_livraison && commande.status !== 'livré' && (
          <View style={styles.pinCard}>
            <View style={styles.pinHeader}>
              <Text style={styles.pinTitle}>🔐 Code de livraison</Text>
            </View>
            <Text style={styles.pinInstruction}>
              Donnez ce code à votre livreur à la réception de votre colis :
            </Text>
            <View style={styles.pinCodeContainer}>
              <Text style={styles.pinCodeText}>{commande.code_livraison}</Text>
            </View>
          </View>
        )}

        {/* INFOS LIVREUR */}
        {hasLivreur && livreur && (
          <View style={styles.livreurCard}>
            <Text style={styles.livreurLabel}>VOTRE LIVREUR</Text>
            <View style={styles.livreurRow}>
              <View style={styles.livreurAvatar}>
                {livreur.photo ? (
                  <Image source={{ uri: livreur.photo }} style={styles.livreurPhoto} />
                ) : (
                  <Text style={styles.livreurEmoji}>👤</Text>
                )}
              </View>
              <View style={styles.livreurInfo}>
                <Text style={styles.livreurNom}>{livreur.nom}</Text>
                <View style={styles.livreurMeta}>
                  <Text style={styles.livreurMetaText}>
                    🛵 {livreur.type_vehicule || 'Moto'}
                  </Text>
                  <Text style={styles.livreurMetaText}>
                    ⭐ {livreur.note_moyenne || '5.0'}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* PROGRESSION */}
        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>📊 Progression</Text>

          <ProgressStep
            icon="✅"
            title="Commande confirmée"
            subtitle="Votre commande a été reçue"
            status={getStepStatus('confirmee')}
          />
          <ProgressStep
            icon="👤"
            title="Livreur assigné"
            subtitle={hasLivreur ? `${livreur?.nom} a pris votre commande` : 'En attente d\'un livreur'}
            status={getStepStatus('en_cours')}
          />
          <ProgressStep
            icon="🛵"
            title="En route vers vous"
            subtitle={livreurPosition ? 'Le livreur est en chemin' : 'Le livreur va bientôt partir'}
            status={getStepStatus('en_livraison')}
          />
          <ProgressStep
            icon="🏠"
            title="Livré"
            subtitle="Votre commande est arrivée"
            status={getStepStatus('livre')}
            isLast
          />
        </View>

        {/* DÉTAILS COMMANDE */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>📋 Détails de la commande</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>📍 Adresse</Text>
            <Text style={styles.detailValue} numberOfLines={2}>
              {commande.adresse}
            </Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>📞 Téléphone</Text>
            <Text style={styles.detailValue}>{commande.telephone}</Text>
          </View>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>💰 Total</Text>
            <Text style={styles.detailValue}>
              {commande.total?.toLocaleString()} FCFA
            </Text>
          </View>
        </View>

        {/* ACTIONS */}
        {hasLivreur && livreur && (
          <TouchableOpacity
            style={styles.callBtn}
            onPress={handleCallLivreur}
          >
            <Text style={styles.callBtnText}>
              📞 Contacter {livreur.nom}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.homeBtn}
          onPress={() => {
            lightHaptic();
            navigation.navigate('Home');
          }}
        >
          <Text style={styles.homeBtnText}>🏠 Retour à l'accueil</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function ProgressStep({ icon, title, subtitle, status, isLast = false }: any) {
  const getIconBg = () => {
    if (status === 'done') return '#2E7D32';
    if (status === 'current') return '#FF8C42';
    return '#E0E0E0';
  };

  const getTextColor = () => {
    if (status === 'done') return '#2E7D32';
    if (status === 'current') return '#FF8C42';
    return '#999';
  };

  return (
    <View style={styles.stepRow}>
      <View style={styles.stepLeft}>
        <View style={[styles.stepCircle, { backgroundColor: getIconBg() }]}>
          <Text style={styles.stepIcon}>{icon}</Text>
        </View>
        {!isLast && <View style={styles.stepLine} />}
      </View>
      <View style={styles.stepRight}>
        <Text style={[styles.stepTitle, { color: getTextColor() }]}>
          {title}
        </Text>
        <Text style={styles.stepSubtitle}>{subtitle}</Text>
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
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyEmoji: { fontSize: 70, marginBottom: 15 },
  emptyText: { fontSize: 16, color: '#666' },
  scrollContent: { padding: 15 },
  mapContainer: { marginBottom: 15, borderRadius: 15, overflow: 'hidden' },
  map: { width: '100%', height: 250 },
  liveBadge: {
    position: 'absolute', top: 10, right: 10,
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
    flexDirection: 'row', alignItems: 'center', gap: 6,
  },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4CAF50' },
  liveText: { color: 'white', fontSize: 11, fontWeight: 'bold' },

  // ✅ Styles pour l'encart Code PIN
  pinCard: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 15, marginBottom: 15,
    borderWidth: 2, borderColor: '#FF8C42', borderStyle: 'dashed',
  },
  pinHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  pinTitle: { fontSize: 16, fontWeight: 'bold', color: '#E65100' },
  pinInstruction: { fontSize: 13, color: '#BF360C', marginBottom: 12 },
  pinCodeContainer: {
    backgroundColor: 'white', paddingVertical: 12, borderRadius: 10,
    alignItems: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1, shadowRadius: 3, elevation: 2,
  },
  pinCodeText: { fontSize: 32, fontWeight: 'bold', color: '#FF8C42', letterSpacing: 8 },

  livreurCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  livreurLabel: { fontSize: 11, color: '#999', fontWeight: '700', letterSpacing: 1, marginBottom: 12 },
  livreurRow: { flexDirection: 'row', alignItems: 'center' },
  livreurAvatar: {
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 15, borderWidth: 2, borderColor: '#2E7D32', overflow: 'hidden',
  },
  livreurPhoto: { width: '100%', height: '100%' },
  livreurEmoji: { fontSize: 28 },
  livreurInfo: { flex: 1 },
  livreurNom: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 6 },
  livreurMeta: { flexDirection: 'row', gap: 15 },
  livreurMetaText: { fontSize: 13, color: '#666' },
  progressCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  progressTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  stepRow: { flexDirection: 'row', minHeight: 60 },
  stepLeft: { alignItems: 'center', marginRight: 15 },
  stepCircle: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center',
  },
  stepIcon: { fontSize: 20 },
  stepLine: { width: 2, flex: 1, backgroundColor: '#E0E0E0', marginVertical: 4 },
  stepRight: { flex: 1, paddingTop: 5, paddingBottom: 20 },
  stepTitle: { fontSize: 15, fontWeight: 'bold', marginBottom: 3 },
  stepSubtitle: { fontSize: 12, color: '#999', lineHeight: 16 },
  detailsCard: {
    backgroundColor: 'white', borderRadius: 15, padding: 15, marginBottom: 15,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  detailsTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 12 },
  detailRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: '#F5F5F5',
  },
  detailLabel: { fontSize: 13, color: '#666' },
  detailValue: { fontSize: 13, color: '#333', fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  callBtn: {
    backgroundColor: '#FF8C42', padding: 15, borderRadius: 12,
    alignItems: 'center', marginBottom: 10,
  },
  callBtnText: { color: 'white', fontSize: 15, fontWeight: 'bold' },
  homeBtn: {
    backgroundColor: 'white', padding: 15, borderRadius: 12,
    alignItems: 'center', borderWidth: 2, borderColor: '#2E7D32',
  },
  homeBtnText: { color: '#2E7D32', fontSize: 15, fontWeight: 'bold' },
});