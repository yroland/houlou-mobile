/**
 * Service Mapbox Directions
 * Calcule itinéraires réels, distances et ETA
 */

// ✅ Token public Mapbox (doit commencer par "pk.")
const MAPBOX_TOKEN = process.env.EXPO_PUBLIC_MAPBOX_TOKEN;

const MAPBOX_BASE_URL = 'https://api.mapbox.com/directions/v5/mapbox';

// ============ TYPES ============
export type RouteCoordinate = {
  latitude: number;
  longitude: number;
};

export type RouteResult = {
  coordinates: RouteCoordinate[];    // Points de la route pour polyline
  distance: number;                   // En mètres
  duration: number;                   // En secondes
  distanceText: string;               // "2.5 km"
  durationText: string;               // "8 min"
};

// ============ FORMAT DISTANCE ============
const formatDistance = (meters: number): string => {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

// ============ FORMAT DURÉE ============
const formatDuration = (seconds: number): string => {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const remainingMins = mins % 60;
  return `${hours}h${remainingMins > 0 ? ` ${remainingMins}min` : ''}`;
};

// ============ CALCUL ITINÉRAIRE ============
export const getRoute = async (
  start: RouteCoordinate,
  end: RouteCoordinate
): Promise<RouteResult | null> => {
  try {
    console.log('🗺️ Calcul itinéraire Mapbox...');
    console.log('   Départ:', start.latitude, start.longitude);
    console.log('   Arrivée:', end.latitude, end.longitude);

    // Format: longitude,latitude;longitude,latitude
    const coords = `${start.longitude},${start.latitude};${end.longitude},${end.latitude}`;

        // ✅ Utilisation de "driving-traffic" pour prendre en compte les embouteillages
    const url = `${MAPBOX_BASE_URL}/driving-traffic/${coords}?geometries=geojson&overview=full&steps=false&access_token=${MAPBOX_TOKEN}`;

    console.log('🔍 Appel API Mapbox...');
    console.log('🔑 Token au moment de l\'appel:', JSON.stringify(MAPBOX_TOKEN));
console.log('🔗 URL complète:', url);
    const response = await fetch(url);

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ Mapbox HTTP ${response.status}:`, errorText);
      return null;
    }

    const data = await response.json();

    if (!data.routes || data.routes.length === 0) {
      console.error('❌ Aucun itinéraire trouvé');
      return null;
    }

    const route = data.routes[0];

    // Convertir GeoJSON coordinates [lng, lat] → { latitude, longitude }
    const coordinates: RouteCoordinate[] = route.geometry.coordinates.map(
      (coord: [number, number]) => ({
        latitude: coord[1],
        longitude: coord[0],
      })
    );

    const distance = route.distance;      // en mètres
    const duration = route.duration;      // en secondes

    console.log('✅ Itinéraire calculé:', formatDistance(distance), '-', formatDuration(duration));

    return {
      coordinates,
      distance,
      duration,
      distanceText: formatDistance(distance),
      durationText: formatDuration(duration),
    };
  } catch (err: any) {
    console.error('❌ Erreur Mapbox:', err.message);
    return null;
  }
};

// ============ CALCUL DISTANCE VOL D'OISEAU (fallback) ============
export const calculateDistance = (
  start: RouteCoordinate,
  end: RouteCoordinate
): number => {
  const R = 6371e3; // Rayon de la Terre en mètres
  const φ1 = (start.latitude * Math.PI) / 180;
  const φ2 = (end.latitude * Math.PI) / 180;
  const Δφ = ((end.latitude - start.latitude) * Math.PI) / 180;
  const Δλ = ((end.longitude - start.longitude) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // mètres
};