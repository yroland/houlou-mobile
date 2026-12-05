import { getRoute, RouteCoordinate } from './mapboxService';

// ⚙️ CONFIGURATION DES TARIFS
const BASE_FEE = 200;      // Frais de base
const PRICE_PER_KM = 150;  // Prix par kilomètre
const PRICE_PER_MIN = 10;  // Prix par minute

// 📍 POINT DE DÉPART : Marché Gouro d'Adjamé
const DEPART_POINT: RouteCoordinate = {
  latitude: 5.3582, 
  longitude: -4.0225,
};

// ✅ On ajoute les coordonnées du client en paramètre (plus de simulation !)
export const calculateDynamicDeliveryFee = async (
  clientCoordinate: RouteCoordinate
): Promise<number> => {
  try {
    // Calcul de l'itinéraire entre le MARCHÉ GOURO et le CLIENT
    const route = await getRoute(DEPART_POINT, clientCoordinate);

    if (!route) {
      console.log('⚠️ Impossible de calculer l\'itinéraire, frais par défaut appliqués');
      return 1500;
    }

    // Appliquer la formule (Distance + Temps)
    const distanceKm = route.distance / 1000;
    const durationMin = route.duration / 60;

    const calculatedFee = 
      BASE_FEE + 
      (distanceKm * PRICE_PER_KM) + 
      (durationMin * PRICE_PER_MIN);

    // Arrondir au multiple de 50 le plus proche
    const finalFee = Math.round(calculatedFee / 50) * 50;

    return finalFee;

  } catch (error) {
    console.error('❌ Erreur calcul frais:', error);
    return 1500; 
  }
};