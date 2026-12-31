import { supabaseFetch } from '../context/SupabaseContext';

// ============ TYPES ============
export type Partenaire = {
  id: number;
  nom: string;
  logo: string;
  categorie: string;
  description: string;
  telephone: string;
  adresse: string;
  offre: string;
  code_promo: string;
  date_debut?: string | null;       // ✅ AJOUT
  date_expiration?: string | null;
  ordre?: number;
  actif?: boolean;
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