import React, {
  createContext, useState, useContext, useCallback, useEffect
} from 'react';
import { supabaseFetch } from './SupabaseContext';
import { useAuth } from './AuthContext';
import { isModeCoursier } from '../utils/config';
import { calculateDynamicDeliveryFee } from '../utils/deliveryFeeService';

// ============ TYPES ============
export type Livreur = {
  id: number;
  user_id: string;
  nom: string;
  email: string;
  telephone: string;
  photo: string;
  type_vehicule: string;
  couleur_vehicule: string;
  matricule: string;
  numero_cni: string;
  numero_permis: string;
  zone_preferee: string;
  solde: number;
  taux_commission: number;
  solde_minimum: number;
  status: string;
  is_online: boolean;
  points: number;
  niveau: string;
  total_livraisons: number;
  note_moyenne: number;
  total_gains: number;
  gains_semaine: number;
  derniere_connexion?: string;
};

export type CommandeDisponible = {
  id: number;
  reference: string;
  adresse: string;
  telephone: string;
  total: number;
  status: string;
  created_at: string;
  reward?: number;
  distance?: string;
  instructions?: string;
  coursier_nom?: string;
  coursier_telephone?: string;
  coursier_photo?: string;
  coursier_assigne_at?: string;
  isPreteParCoursier?: boolean;
};

export type Transaction = {
  id: number;
  livreur_id: string;
  type: string;
  montant: number;
  solde_apres: number;
  description: string;
  commande_id: number | null;
  created_at: string;
};

type LivreurStats = {
  pendingOrders: number;
  todayEarnings: number;
  deliveriesToday: number;
  currentOrder: CommandeDisponible | null;
};

type LivreurContextType = {
  livreur: Livreur | null;
  loading: boolean;
  stats: LivreurStats;
  availableOrders: CommandeDisponible[];
  transactions: Transaction[];
  reloadLivreur: () => Promise<void>;
  reloadTransactions: () => Promise<void>;
  loadCurrentOrder: () => Promise<void>;
  toggleStatus: () => Promise<void>;
  acceptOrder: (orderId: number) => Promise<boolean>;
  updateOrderStatus: (orderId: number, status: string) => Promise<void>;
  rechargerSolde: (montant: number) => Promise<boolean>;
  getOrderById: (orderId: number) => CommandeDisponible | undefined;
};

const LivreurContext = createContext<LivreurContextType | undefined>(undefined);

const FRAIS_LIVRAISON: { [key: string]: number } = {
  'cocody': 2000, 'plateau': 1000, 'yopougon': 2000,
  'marcory': 1500, 'treichville': 1500, 'koumassi': 1500,
  'abobo': 2000, 'adjamé': 1500, 'port-bouët': 1500,
};
const FRAIS_DEFAUT = 1500;

export function LivreurProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser } = useAuth();
  const [livreur, setLivreur] = useState<Livreur | null>(null);
  const [availableOrders, setAvailableOrders] = useState<CommandeDisponible[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentOrder, setCurrentOrder] = useState<CommandeDisponible | null>(null);

  // ============ CHARGER LE LIVREUR ============
  const reloadLivreur = useCallback(async () => {
    if (!authUser?.id) {
      setLivreur(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      console.log('🛵 Chargement du livreur...');

      const data = await supabaseFetch(
        `livreurs?select=*&user_id=eq.${authUser.id}`
      );

      if (data && data.length > 0) {
        setLivreur(data[0]);
        console.log('✅ Livreur chargé:', data[0].nom, '- Solde:', data[0].solde, '- Gains:', data[0].total_gains);
      } else {
        setLivreur(null);
        console.log('ℹ️ Aucun profil livreur trouvé');
      }
    } catch (err: any) {
      console.error('❌ Erreur chargement livreur:', err.message);
      setLivreur(null);
    } finally {
      setLoading(false);
    }
  }, [authUser?.id]);

    // ============ CHARGER LES COMMANDES DISPONIBLES ============
  const loadAvailableOrders = useCallback(async () => {
    if (!livreur || !livreur.is_online) {
      setAvailableOrders([]);
      return;
    }

    try {
      console.log('📦 Chargement des commandes disponibles...');

      let query = '';
      
      if (isModeCoursier()) {
        query = `commandes?select=*&status=eq.en_cours&coursier_prepare_at=not.is.null&livreur_id=is.null&order=coursier_prepare_at.asc`;
      } else {
        query = `commandes?select=*&status=eq.confirmee&livreur_id=is.null&order=created_at.asc`;
      }

      const data = await supabaseFetch(query);

      // ✅ ON CALCULE LE VRAI FRAIS DE LIVRAISON POUR CHAQUE COMMANDE
      const enriched = await Promise.all((data || []).map(async (cmd: any) => {
        let reward = 1500; // Valeur par défaut si le calcul échoue

        // Si la commande a des coordonnées GPS, on utilise Mapbox
        if (cmd.latitude && cmd.longitude) {
          const clientCoords = { 
            latitude: Number(cmd.latitude), 
            longitude: Number(cmd.longitude) 
          };
          // On appelle ton service de calcul
          reward = await calculateDynamicDeliveryFee(clientCoords);
        } else {
          // Fallback : Si pas de coordonnées, on met un prix de base
          console.log('⚠️ Coordonnées manquantes pour la commande', cmd.id);
        }

        return {
          ...cmd,
          reward: reward, // 👈 Le livreur voit le vrai prix !
          distance: 'Calculé par Mapbox',
          isPreteParCoursier: isModeCoursier() && cmd.status === 'en_cours' && !!cmd.coursier_nom,
        };
      }));

      setAvailableOrders(enriched);
      console.log('✅ Commandes disponibles:', enriched.length);
    } catch (err: any) {
      console.error('❌ Erreur commandes:', err.message);
      setAvailableOrders([]);
    }
  }, [livreur]);

  // ============ CHARGER LA COURSE EN COURS ============
  const loadCurrentOrder = useCallback(async () => {
    if (!livreur?.user_id) {
      setCurrentOrder(null);
      return;
    }

    try {
      console.log('🛵 Chargement de la course en cours...');

      const data = await supabaseFetch(
        `commandes?select=*&livreur_id=eq.${livreur.user_id}&status=in.(confirmee,en_cours,en_livraison)&order=created_at.desc&limit=1`
      );

      if (data && data.length > 0) {
        const order = data[0];
        const adresseLower = (order.adresse || '').toLowerCase();
        let reward = FRAIS_DEFAUT;
        for (const [zone, prix] of Object.entries(FRAIS_LIVRAISON)) {
          if (adresseLower.includes(zone)) {
            reward = prix;
            break;
          }
        }
        setCurrentOrder({ ...order, reward, distance: '2.5 km' });
        console.log('✅ Course en cours:', order.reference);
      } else {
        setCurrentOrder(null);
        console.log('ℹ️ Aucune course en cours');
      }
    } catch (err: any) {
      console.error('❌ Erreur currentOrder:', err.message);
      setCurrentOrder(null);
    }
  }, [livreur?.user_id]);

  // ============ CHARGER LES TRANSACTIONS ============
  const reloadTransactions = useCallback(async () => {
    if (!livreur?.user_id) {
      setTransactions([]);
      return;
    }

    try {
      console.log('📊 Chargement des transactions...');
      const data = await supabaseFetch(
        `transactions_livreur?select=*&livreur_id=eq.${livreur.user_id}&order=created_at.desc&limit=50`
      );
      setTransactions(data || []);
      console.log('✅ Transactions chargées:', data?.length || 0);
    } catch (err: any) {
      console.error('❌ Erreur transactions:', err.message);
      setTransactions([]);
    }
  }, [livreur?.user_id]);

  // ============ INITIALISATION ============
  useEffect(() => {
    reloadLivreur();
  }, [reloadLivreur]);

  useEffect(() => {
    if (livreur?.is_online) {
      loadAvailableOrders();
    } else {
      setAvailableOrders([]);
    }
  }, [livreur?.is_online, loadAvailableOrders]);

  useEffect(() => {
    if (livreur) {
      reloadTransactions();
      loadCurrentOrder();
    }
  }, [livreur?.id, reloadTransactions, loadCurrentOrder]);

  // ============ TOGGLE STATUT ============
  const toggleStatus = async (): Promise<void> => {
    if (!livreur) return;

    const newStatus = !livreur.is_online;
    console.log('🔄 Changement statut:', newStatus ? 'EN LIGNE' : 'HORS LIGNE');

    try {
      await supabaseFetch(`livreurs?id=eq.${livreur.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ is_online: newStatus }),
      });

      setLivreur({ ...livreur, is_online: newStatus });
      console.log('✅ Statut mis à jour');
    } catch (err: any) {
      console.error('❌ Erreur toggle:', err.message);
    }
  };

  // ============ ACCEPTER UNE COURSE ============
  const acceptOrder = async (orderId: number): Promise<boolean> => {
    if (!livreur) return false;

    if (livreur.solde < livreur.solde_minimum) {
      console.log('❌ Solde insuffisant');
      return false;
    }

    const order = availableOrders.find((o) => o.id === orderId);
    if (!order) return false;

    const fraisLivraison = order.reward || FRAIS_DEFAUT;
    const commission = Math.round((fraisLivraison * livreur.taux_commission) / 100);
    const gainNet = fraisLivraison - commission;
    const nouveauSolde = livreur.solde - commission;
    const nouveauTotalGains = (livreur.total_gains || 0) + gainNet;
    const nouveauGainsSemaine = (livreur.gains_semaine || 0) + gainNet;

    console.log(`💰 Frais livraison: ${fraisLivraison} FCFA`);
    console.log(`💸 Commission (${livreur.taux_commission}%): ${commission} FCFA`);
    console.log(`✅ Gain net: ${gainNet} FCFA`);

    try {
      // 1. Débiter la commission + créditer les gains
      await supabaseFetch(`livreurs?id=eq.${livreur.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          solde: nouveauSolde,
          total_gains: nouveauTotalGains,
          gains_semaine: nouveauGainsSemaine,
        }),
      });

      // 2. Assigner la commande
      await supabaseFetch(`commandes?id=eq.${orderId}`, {
  method: 'PATCH',
  headers: { 'Prefer': 'return=minimal' },
  body: JSON.stringify({
    livreur_id: livreur.user_id,
    livreur_telephone: livreur.telephone,
    // ✅ On garde le statut 'en_cours' tant que le livreur n'a pas démarré
  }),
});

      // 3. Créer transaction de GAIN
      await supabaseFetch('transactions_livreur', {
        method: 'POST',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          livreur_id: livreur.user_id,
          type: 'gain',
          montant: gainNet,
          solde_apres: nouveauSolde,
          description: `Gain course ${order.reference || order.id} - Livraison ${fraisLivraison} F - Commission ${commission} F`,
          commande_id: orderId,
        }),
      });

      // 4. Update state
      setLivreur({
        ...livreur,
        solde: nouveauSolde,
        total_gains: nouveauTotalGains,
        gains_semaine: nouveauGainsSemaine,
      });
      setCurrentOrder({ ...order, status: 'confirmee' });
      setAvailableOrders((prev) => prev.filter((o) => o.id !== orderId));
      await reloadTransactions();

      console.log('✅ Course acceptée');
      return true;
    } catch (err: any) {
      console.error('❌ Erreur acceptation:', err.message);
      return false;
    }
  };

  // ============ RECHARGER (MOCK) ============
  const rechargerSolde = useCallback(async (montant: number): Promise<boolean> => {
    if (!livreur) return false;

    try {
      const nouveauSolde = livreur.solde + montant;
      console.log(`💰 Rechargement MOCK: +${montant} FCFA → ${nouveauSolde} FCFA`);

      await supabaseFetch(`livreurs?id=eq.${livreur.id}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          solde: nouveauSolde,
        }),
      });

      await supabaseFetch('transactions_livreur', {
        method: 'POST',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({
          livreur_id: livreur.user_id,
          type: 'recharge',
          montant: montant,
          solde_apres: nouveauSolde,
          description: `Recharge Mobile Money (MOCK) - ${montant} FCFA`,
        }),
      });

      setLivreur({ ...livreur, solde: nouveauSolde });
      await reloadTransactions();

      console.log('✅ Rechargement réussi');
      return true;
    } catch (err: any) {
      console.error('❌ Erreur rechargement:', err.message);
      return false;
    }
  }, [livreur, reloadTransactions]);

  // ============ UPDATE ORDER STATUS ============
  const updateOrderStatus = async (orderId: number, status: string): Promise<void> => {
    if (!currentOrder || currentOrder.id !== orderId) return;

    try {
      await supabaseFetch(`commandes?id=eq.${orderId}`, {
        method: 'PATCH',
        headers: { 'Prefer': 'return=minimal' },
        body: JSON.stringify({ status }),
      });

      if (status === 'livré' || status === 'annulé') {
        if (status === 'livré' && livreur) {
          await supabaseFetch(`livreurs?id=eq.${livreur.id}`, {
            method: 'PATCH',
            headers: { 'Prefer': 'return=minimal' },
            body: JSON.stringify({
              total_livraisons: (livreur.total_livraisons || 0) + 1,
              points: (livreur.points || 0) + 10,
            }),
          });
          setLivreur({
            ...livreur,
            total_livraisons: (livreur.total_livraisons || 0) + 1,
            points: (livreur.points || 0) + 10,
          });
        }
        setCurrentOrder(null);
      } else {
        setCurrentOrder({ ...currentOrder, status });
      }

      console.log('✅ Statut mis à jour:', status);
    } catch (err: any) {
      console.error('❌ Erreur update status:', err.message);
    }
  };

  const getOrderById = (orderId: number) => {
    return availableOrders.find((o) => o.id === orderId) ||
           (currentOrder?.id === orderId ? currentOrder : undefined);
  };

  const stats: LivreurStats = {
    pendingOrders: availableOrders.length,
    todayEarnings: 0,
    deliveriesToday: 0,
    currentOrder,
  };

  return (
    <LivreurContext.Provider value={{
      livreur,
      loading,
      stats,
      availableOrders,
      transactions,
      reloadLivreur,
      reloadTransactions,
      loadCurrentOrder,
      toggleStatus,
      acceptOrder,
      updateOrderStatus,
      rechargerSolde,
      getOrderById,
    }}>
      {children}
    </LivreurContext.Provider>
  );
}

export function useLivreur() {
  const context = useContext(LivreurContext);
  if (!context) {
    throw new Error('useLivreur must be used within a LivreurProvider');
  }
  return context;
}