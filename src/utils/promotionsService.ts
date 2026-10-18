import { supabaseFetch } from '../context/SupabaseContext';

// ============ TYPES ============
export type Promotion = {
  id: number;
  titre: string;
  description: string;
  image: string;
  type: 'promo' | 'pub' | 'event';
  reduction_pourcent: number | null;
  code_promo: string | null;
  date_debut: string | null;
  date_fin: string | null;
  actif: boolean;
  ordre: number;
  lien_externe: string | null;
  categories: string[] | null;
  created_at: string;
};

// ============ CHARGER LES PROMOTIONS ACTIVES ============
export const fetchPromotions = async (): Promise<Promotion[]> => {
  try {
    console.log('🎁 Chargement des promotions...');

    const data = await supabaseFetch(
      `promotions?select=*&actif=eq.true&order=ordre.asc`
    );

    if (!data || data.length === 0) {
      console.log('ℹ️ Aucune promotion active');
      return [];
    }

    // Filtrer les promos expirées
    const now = new Date();
    const actives = data.filter((p: Promotion) => {
      if (p.date_fin && new Date(p.date_fin) < now) return false;
      return true;
    });

    console.log('✅ Promotions chargées:', actives.length);
    return actives;
  } catch (err: any) {
    console.error('❌ Erreur fetchPromotions:', err.message);
    return [];
  }
};

// ============ CHARGER UNE PROMO PAR ID ============
export const fetchPromotionById = async (
  id: number
): Promise<Promotion | null> => {
  try {
    const data = await supabaseFetch(
      `promotions?select=*&id=eq.${id}`
    );
    if (!data || data.length === 0) return null;
    return data[0];
  } catch (err: any) {
    console.error('❌ Erreur fetchPromotionById:', err.message);
    return null;
  }
};

// ============ DÉTECTION IMAGE VS EMOJI ============
export const isImageUrl = (image: string): boolean => {
  return image?.startsWith('http://') || image?.startsWith('https://');
};

// ============ COULEURS PAR TYPE ============
export const getTypeColor = (type: string): [string, string] => {
  switch (type) {
    case 'promo':
      return ['#FF8C42', '#E65100'];   // Orange
    case 'pub':
      return ['#2196F3', '#0D47A1'];   // Bleu
    case 'event':
      return ['#9C27B0', '#4A148C'];   // Violet
    default:
      return ['#2E7D32', '#1B5E20'];   // Vert
  }
};

// ============ LABEL PAR TYPE ============
export const getTypeLabel = (type: string): string => {
  switch (type) {
    case 'promo': return '🎁 Promo';
    case 'pub': return '📢 Info';
    case 'event': return '🎉 Événement';
    default: return '📌';
  }
};