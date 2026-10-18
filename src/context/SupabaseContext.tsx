import React, { createContext, useContext, useState, useCallback } from 'react';

import Constants from 'expo-constants';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL
  || Constants.expoConfig?.extra?.supabaseUrl
  || 'https://xfhdqtjudccfkhonyple.supabase.co'; // fallback dev

const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY
  || Constants.expoConfig?.extra?.supabaseKey
  || 'sb_publishable_5VELnIk7dpWR1GcCtjvhGg_A3flMCnS'; // fallback dev

console.log('🔑 Supabase:', SUPABASE_URL);

type Produit = {
  id: number;
  nom: string;
  prix: string;
  image: string;
  origine: string;
  description?: string;
  categorie?: string;
};

type SupabaseContextType = {
  produits: Produit[];
  loading: boolean;
  fetchProduits: (retryCount?: number) => Promise<void>;
  getFavorites: (userId: string) => Promise<number[]>;
  addToFavorites: (userId: string, produitId: number) => Promise<void>;
  removeFromFavorites: (userId: string, produitId: number) => Promise<void>;
  createCommande: (commande: any) => Promise<any>;
  createCommandeWithItems: (commande: any, items: any[]) => Promise<any>;
  getNextSequence: () => Promise<number>;
};

const SupabaseContext = createContext<SupabaseContextType | undefined>(undefined);

export const TEMP_USER_ID = '00000000-0000-0000-0000-000000000001';

// ============ HELPER FETCH MANUEL CORRIGÉ ============
export const supabaseFetch = async (endpoint: string, options: any = {}) => {
  const url = `${SUPABASE_URL}/rest/v1/${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'apikey': SUPABASE_KEY,
      'Authorization': `Bearer ${SUPABASE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP ${response.status}: ${errorText}`);
  }

  // ✅ GESTION DES RÉPONSES VIDES (fix du bug JSON Parse)
  const text = await response.text();
  if (!text || text.trim() === '') {
    return null;
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    console.warn('⚠️ Impossible de parser la réponse:', text);
    return null;
  }
};
// =====================================================

export function SupabaseProvider({ children }: { children: React.ReactNode }) {
  const [produits, setProduits] = useState<Produit[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchProduits = useCallback(async (retryCount = 0): Promise<void> => {
    try {
      setLoading(true);
      console.log(`🔍 Récupération des produits... (tentative ${retryCount + 1})`);

      const data = await supabaseFetch(
        'produits?select=id,nom,prix,image,origine,description,categorie&order=id'
      );

      console.log("✅ Produits récupérés:", data?.length || 0);
      setProduits(data || []);
    } catch (err: any) {
      console.error("❌ Exception fetchProduits:", err.message);

      if (retryCount < 2 && err.message?.includes('520')) {
        console.log(`🔄 Retry ${retryCount + 1}/2 dans 2 secondes...`);
        await new Promise(r => setTimeout(r, 2000));
        return fetchProduits(retryCount + 1);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const getFavorites = useCallback(async (userId: string) => {
    try {
      const data = await supabaseFetch(
        `favoris?select=produit_id&user_id=eq.${userId}`
      );
      if (!data) return [];
      return data.map((f: any) => f.produit_id);
    } catch (err: any) {
      console.error("❌ Erreur récupération favoris:", err.message);
      return [];
    }
  }, []);

 const addToFavorites = useCallback(async (userId: string, produitId: number) => {
  try {
    await supabaseFetch('favoris', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify({ user_id: userId, produit_id: produitId }),
    });
    console.log("✅ Favori ajouté");
  } catch (err: any) {
    // ✅ GESTION DU 409 (déjà en favori) - on ignore silencieusement
    if (err.message?.includes('409') || err.message?.includes('duplicate key')) {
      console.log("ℹ️ Favori déjà présent en base (ignoré)");
      return; // Pas d'erreur, c'est bon
    }
    console.error("❌ Erreur ajout favori:", err.message);
    throw err;
  }
}, []);

  const removeFromFavorites = useCallback(async (userId: string, produitId: number) => {
    try {
      await supabaseFetch(
        `favoris?user_id=eq.${userId}&produit_id=eq.${produitId}`,
        { method: 'DELETE' }
      );
      console.log("✅ Favori supprimé");
    } catch (err: any) {
      console.error("❌ Erreur suppression favori:", err.message);
      throw err;
    }
  }, []);

  const createCommande = useCallback(async (commande: any) => {
    return await supabaseFetch('commandes', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify([commande]),
    });
  }, []);

  const createCommandeWithItems = useCallback(async (commande: any, items: any[]) => {
    console.log("📦 Création de la commande...");

    const commandeData = await supabaseFetch('commandes', {
      method: 'POST',
      headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify([commande]),
    });

    const commandeId = commandeData[0].id;

    const itemsToInsert = items.map((item: any) => ({
      commande_id: commandeId,
      produit_id: item.id,
      quantite: item.quantity,
      prix_unitaire: item.price,
    }));

    await supabaseFetch('items_commande', {
      method: 'POST',
      headers: { 'Prefer': 'return=minimal' },
      body: JSON.stringify(itemsToInsert),
    });

    return commandeData[0];
  }, []);

  // ============ COMPTER LES COMMANDES DU JOUR ============
const getNextSequence = useCallback(async (): Promise<number> => {
  try {
    // Date d'aujourd'hui au format ISO (début de journée)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Compter les commandes créées aujourd'hui
    const data = await supabaseFetch(
      `commandes?select=id&created_at=gte.${today.toISOString()}`
    );

    const count = data?.length || 0;
    console.log('🔢 Commandes aujourd\'hui:', count, '→ séquence:', count + 1);
    return count + 1;
  } catch (err) {
    console.error('❌ Erreur count commandes:', err);
    return 1; // Fallback
  }
}, []);

  return (
    <SupabaseContext.Provider value={{
      produits,
      loading,
      fetchProduits,
      getFavorites,
      addToFavorites,
      removeFromFavorites,
      createCommande,
      createCommandeWithItems,
      getNextSequence,
    }}>
      {children}
    </SupabaseContext.Provider>
  );
}

export function useSupabase() {
  const context = useContext(SupabaseContext);
  if (!context) {
    throw new Error('useSupabase must be used within a SupabaseProvider');
  }
  return context;
}