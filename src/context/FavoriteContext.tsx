import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabaseFetch } from './SupabaseContext';

type FavoriteItem = {
  id: number;
  name: string;
  price: string;
  image: string;
  origine: string;
};

type FavoriteContextType = {
  favorites: FavoriteItem[];
  loading: boolean;
  addToFavorites: (product: any) => void;
  removeFromFavorites: (id: number) => void;
  isFavorite: (id: number) => boolean;
  getFavoritesCount: () => number;
  reloadFavorites: () => Promise<void>;
};

const FavoriteContext = createContext<FavoriteContextType | undefined>(undefined);

export function FavoriteProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);
  const { user: authUser } = useAuth();

  // ✅ CHARGEMENT AUTO DES FAVORIS DEPUIS SUPABASE
  useEffect(() => {
    if (authUser?.id) {
      reloadFavorites();
    } else {
      setFavorites([]);
    }
  }, [authUser?.id]);

  const reloadFavorites = async () => {
    if (!authUser?.id) return;
    try {
      setLoading(true);
      console.log('❤️ Chargement des favoris depuis Supabase...');

      // Récupère les IDs des favoris
      const favorisData = await supabaseFetch(
        `favoris?select=produit_id&user_id=eq.${authUser.id}`
      );

      if (!favorisData || favorisData.length === 0) {
        console.log('❤️ Aucun favori en base');
        setFavorites([]);
        return;
      }

      const produitIds = favorisData.map((f: any) => f.produit_id);
      console.log('❤️ IDs favoris:', produitIds);

      // Récupère les détails des produits favoris
      const produitsData = await supabaseFetch(
        `produits?select=id,nom,prix,image,origine&id=in.(${produitIds.join(',')})`
      );

      const favItems: FavoriteItem[] = (produitsData || []).map((p: any) => ({
        id: p.id,
        name: p.nom,
        price: p.prix,
        image: p.image,
        origine: p.origine,
      }));

      console.log('✅ Favoris chargés:', favItems.length);
      setFavorites(favItems);
    } catch (err: any) {
      console.error('❌ Erreur chargement favoris:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const addToFavorites = (product: any) => {
    setFavorites(current => {
      const exists = current.some(item => item.id === product.id);
      if (exists) return current;
      
      return [...current, {
        id: product.id,
        name: product.nom,
        price: product.prix,
        image: product.image,
        origine: product.origine,
      }];
    });
  };

  const removeFromFavorites = (id: number) => {
    setFavorites(current => current.filter(item => item.id !== id));
  };

  const isFavorite = (id: number) => {
    return favorites.some(item => item.id === id);
  };

  const getFavoritesCount = () => {
    return favorites.length;
  };

  return (
    <FavoriteContext.Provider value={{
      favorites,
      loading,
      addToFavorites,
      removeFromFavorites,
      isFavorite,
      getFavoritesCount,
      reloadFavorites,
    }}>
      {children}
    </FavoriteContext.Provider>
  );
}

export function useFavorites() {
  const context = useContext(FavoriteContext);
  if (!context) {
    throw new Error('useFavorites must be used within a FavoriteProvider');
  }
  return context;
}