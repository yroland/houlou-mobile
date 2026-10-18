import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';

// ============ TYPES ============
type UserType = 'client' | 'livreur' | 'coursier';

type User = {
  id: string;
  email: string;
  nom?: string;
  telephone?: string;
  photo?: string;
  userType?: UserType;
  // Champs livreur
  typeVehicule?: string;
  couleurVehicule?: string;
  matricule?: string;
  numeroCni?: string;
  numeroPermis?: string;
};

type LivreurData = {
  typeVehicule: string;
  couleurVehicule: string;
  matricule: string;
  numeroCni: string;
  numeroPermis?: string;
  photoCni?: string;
  photoPermis?: string;
  zonePreferee?: string;
};

type CoursierData = {
  numeroCni: string;
  photoCni?: string;
  quartier?: string;
};

type AuthContextType = {
  user: User | null;
  loading: boolean;
  signUp: (
    email: string,
    password: string,
    nom: string,
    telephone: string,
    photo: string | null,
    userType: UserType,
    extraData?: LivreurData | CoursierData
  ) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============ PROVIDER ============
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email || '',
            nom: session.user.user_metadata?.nom,
            telephone: session.user.user_metadata?.telephone,
            photo: session.user.user_metadata?.photo,
            userType: session.user.user_metadata?.userType,
            typeVehicule: session.user.user_metadata?.typeVehicule,
            couleurVehicule: session.user.user_metadata?.couleurVehicule,
            matricule: session.user.user_metadata?.matricule,
            numeroCni: session.user.user_metadata?.numeroCni,
            numeroPermis: session.user.user_metadata?.numeroPermis,
          });
        } else {
          setUser(null);
        }
        setLoading(false);
      }
    );

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const checkSession = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      setUser({
        id: session.user.id,
        email: session.user.email || '',
        nom: session.user.user_metadata?.nom,
        telephone: session.user.user_metadata?.telephone,
        photo: session.user.user_metadata?.photo,
        userType: session.user.user_metadata?.userType,
        typeVehicule: session.user.user_metadata?.typeVehicule,
        couleurVehicule: session.user.user_metadata?.couleurVehicule,
        matricule: session.user.user_metadata?.matricule,
        numeroCni: session.user.user_metadata?.numeroCni,
        numeroPermis: session.user.user_metadata?.numeroPermis,
      });
    }
    setLoading(false);
  };

  // ============ INSCRIPTION ============
  const signUp = async (
    email: string,
    password: string,
    nom: string,
    telephone: string,
    photo: string | null,
    userType: UserType,
    extraData?: LivreurData | CoursierData
  ) => {
    console.log('📝 Inscription en cours...', { userType });

    const metadata: any = {
      nom, telephone, photo, userType,
    };

    // Champs livreur
    if (userType === 'livreur' && extraData) {
      const data = extraData as LivreurData;
      Object.assign(metadata, {
        typeVehicule: data.typeVehicule,
        couleurVehicule: data.couleurVehicule,
        matricule: data.matricule,
        numeroCni: data.numeroCni,
        numeroPermis: data.numeroPermis,
        photoCni: data.photoCni,
        photoPermis: data.photoPermis,
        zonePreferee: data.zonePreferee,
      });
    }

    // Champs coursier
    if (userType === 'coursier' && extraData) {
      const data = extraData as CoursierData;
      Object.assign(metadata, {
        numeroCni: data.numeroCni,
        photoCni: data.photoCni,
        quartier: data.quartier,
      });
    }

    const { data, error } = await supabase.auth.signUp({
      email, password,
      options: { data: metadata },
    });

    if (error) throw error;
    console.log('✅ Inscription réussie:', data.user?.id);

    // Créer l'entrée dans la table livreurs
    if (userType === 'livreur' && data.user && extraData) {
      try {
        const { supabaseFetch } = require('./SupabaseContext');
        const ldata = extraData as LivreurData;
        await supabaseFetch('livreurs', {
          method: 'POST',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            user_id: data.user.id,
            nom, email, telephone, photo,
            type_vehicule: ldata.typeVehicule,
            couleur_vehicule: ldata.couleurVehicule,
            matricule: ldata.matricule || null,
            numero_cni: ldata.numeroCni,
            photo_cni: ldata.photoCni || null,
            numero_permis: ldata.numeroPermis || null,
            photo_permis: ldata.photoPermis || null,
            zone_preferee: ldata.zonePreferee || null,
            status: 'en_attente_validation',
            solde: 0, taux_commission: 15, solde_minimum: 1000,
          }),
        });
      } catch (err: any) {
        console.error('❌ Erreur création livreur:', err.message);
      }
    }

    // Créer l'entrée dans la table coursiers
    if (userType === 'coursier' && data.user && extraData) {
      try {
        const { supabaseFetch } = require('./SupabaseContext');
        const cdata = extraData as CoursierData;
        await supabaseFetch('coursiers', {
          method: 'POST',
          headers: { 'Prefer': 'return=minimal' },
          body: JSON.stringify({
            user_id: data.user.id,
            nom, email, telephone, photo,
            numero_cni: cdata.numeroCni,
            photo_cni: cdata.photoCni || null,
            quartier: cdata.quartier || null,
            status: 'en_attente_validation',
            is_online: false,
            total_courses: 0,
          }),
        });
      } catch (err: any) {
        console.error('❌ Erreur création coursier:', err.message);
      }
    }
  };

  // ============ CONNEXION ============
  const signIn = async (email: string, password: string) => {
    console.log('🔐 Connexion en cours...');
    const { data, error } = await supabase.auth.signInWithPassword({
      email, password,
    });
    if (error) throw error;
    console.log('✅ Connexion réussie:', data.user?.id);
  };

  // ============ DÉCONNEXION ============
  const signOut = async () => {
    console.log('🚪 Déconnexion...');
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
    console.log('✅ Déconnecté');
  };

  return (
    <AuthContext.Provider value={{ user, loading, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}