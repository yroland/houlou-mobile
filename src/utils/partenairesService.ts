import { supabaseFetch } from '../context/SupabaseContext';

// ============ TYPES ============
export type Partenaire = {
  id: number;
  nom: string;
  categorie: string;
  logo: string;
  description: string;
  offre: string;
  code_promo: string;
  adresse: string;
  telephone: string;
  whatsapp: string;
  site_web: string;
  actif: boolean;
  ordre: number;
  date_expiration: string | null;   // ✅ AJOUTÉ
};

// ============ CHARGER TOUS LES PARTENAIRES ============
export const fetchPartenaires = async (): Promise<Partenaire[]> => {
  try {
    console.log('🤝 Chargement des partenaires...');
    const data = await supabaseFetch(
      `partenaires?select=*&actif=eq.true&order=ordre`
    );
    console.log('✅ Partenaires chargés:', data?.length || 0);
    return data || [];
  } catch (err: any) {
    console.error('❌ Erreur fetchPartenaires:', err.message);
    return [];
  }
};

// ============ CHARGER UN PARTENAIRE PAR ID ============
export const fetchPartenaireById = async (
  id: number
): Promise<Partenaire | null> => {
  try {
    const data = await supabaseFetch(
      `partenaires?select=*&id=eq.${id}`
    );
    if (!data || data.length === 0) return null;
    return data[0];
  } catch (err: any) {
    console.error('❌ Erreur fetchPartenaireById:', err.message);
    return null;
  }
};