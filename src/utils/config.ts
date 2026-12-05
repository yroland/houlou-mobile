import { supabaseFetch } from '../context/SupabaseContext';

// On garde le .env comme fallback de secours
export let MODE_APPROVISIONNEMENT: 'COURSIER' | 'ENTREPOT' = 
  (process.env.EXPO_PUBLIC_MODE_APPROVISIONNEMENT || 'COURSIER') as 'COURSIER' | 'ENTREPOT';

// ✅ Nouvelle fonction pour synchroniser depuis Supabase
export const syncModeFromSupabase = async () => {
  try {
    const data = await supabaseFetch('parametres?cle=eq.mode_approvisionnement');
    if (data && data.length > 0) {
      MODE_APPROVISIONNEMENT = data[0].valeur as 'COURSIER' | 'ENTREPOT';
      console.log('🔄 Mode synchronisé depuis Supabase:', MODE_APPROVISIONNEMENT);
    }
  } catch (err) {
    console.error('❌ Impossible de synchroniser le mode:', err);
  }
};

export const isModeCoursier = () => MODE_APPROVISIONNEMENT === 'COURSIER';
export const isModeEntrepot = () => MODE_APPROVISIONNEMENT === 'ENTREPOT';