import { supabaseFetch } from '../context/SupabaseContext';

// ============ TYPES ============
export type Panier = {
  id: number;
  nom: string;
  description: string;
  image: string;
  prix_base: number;
  categorie: string;
  temps_preparation: string;
  portions: number;
  actif: boolean;
};

export type PanierItem = {
  id: number;
  panier_id: number;
  nom: string;
  prix: number;
  quantite_defaut: string;
  obligatoire: boolean;
  image: string;
};

export type PanierExtra = {
  id: number;
  panier_id: number;
  nom: string;
  prix: number;
  quantite: string;
  image: string;
};

export type PanierDetail = Panier & {
  items: PanierItem[];
  extras: PanierExtra[];
};

// ============ CHARGER TOUS LES PANIERS ============
export const fetchPaniers = async (): Promise<Panier[]> => {
  try {
    console.log('🛒 Chargement des paniers repas...');
    const data = await supabaseFetch(
      `paniers?select=*&actif=eq.true&order=id`
    );
    console.log('✅ Paniers repas chargés:', data?.length || 0);
    return data || [];
  } catch (err: any) {
    console.error('❌ Erreur fetchPaniers:', err.message);
    return [];
  }
};

// ============ CHARGER UN PANIER AVEC ITEMS + EXTRAS ============
export const fetchPanierDetail = async (
  panierId: number
): Promise<PanierDetail | null> => {
  try {
    console.log('🔍 Chargement panier repas:', panierId);

    // 1. Charger le panier
    const paniersData = await supabaseFetch(
      `paniers?select=*&id=eq.${panierId}`
    );

    if (!paniersData || paniersData.length === 0) {
      console.error('❌ Panier introuvable');
      return null;
    }

    const panier: Panier = paniersData[0];

    // 2. Charger les items de base
    const itemsData = await supabaseFetch(
      `paniers_items?select=*&panier_id=eq.${panierId}&order=id`
    );

    // 3. Charger les extras
    const extrasData = await supabaseFetch(
      `paniers_extras?select=*&panier_id=eq.${panierId}&order=id`
    );

    console.log(
      '✅ Panier chargé:', panier.nom,
      '- Items:', itemsData?.length || 0,
      '- Extras:', extrasData?.length || 0
    );

    return {
      ...panier,
      items: itemsData || [],
      extras: extrasData || [],
    };
  } catch (err: any) {
    console.error('❌ Erreur fetchPanierDetail:', err.message);
    return null;
  }
};

// ============ CALCUL DU PRIX ============
// Prix = somme(items cochés) + somme(extras cochés)
export const calculatePanierPrice = (
  selectedItems: PanierItem[],
  selectedExtras: PanierExtra[]
): number => {
  const itemsTotal = selectedItems.reduce((sum, item) => sum + item.prix, 0);
  const extrasTotal = selectedExtras.reduce((sum, extra) => sum + extra.prix, 0);
  return itemsTotal + extrasTotal;
};

// ============ FORMATAGE PRIX ============
export const formatPrice = (price: number): string => {
  return price.toLocaleString('fr-FR') + ' FCFA';
};