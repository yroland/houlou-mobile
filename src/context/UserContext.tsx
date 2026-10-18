import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';

type User = {
  nom: string;
  email: string;
  telephone: string;
  photo: string | null;
};

type UserContextType = {
  user: User;
  updateUser: (updates: Partial<User>) => Promise<void>;
  hasPhoto: () => boolean;
  loadFromSupabase: () => Promise<void>;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

const DEFAULT_USER: User = {
  nom: 'Utilisateur',
  email: '',
  telephone: '',
  photo: null,
};

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(DEFAULT_USER);
  const { user: authUser } = useAuth();

  // Charger depuis AsyncStorage au démarrage
  useEffect(() => {
    loadUser();
  }, []);

  // Se synchroniser avec AuthContext
  useEffect(() => {
    if (authUser) {
      const newUser = {
        nom: authUser.nom || 'Utilisateur',
        email: authUser.email || '',
        telephone: authUser.telephone || '',
        photo: authUser.photo || null,
      };
      setUser(newUser);
      AsyncStorage.setItem('@houlou_user', JSON.stringify(newUser)).catch(console.error);
    } else {
      setUser(DEFAULT_USER);
      AsyncStorage.removeItem('@houlou_user').catch(console.error);
    }
  }, [authUser]);

  const loadUser = async () => {
    try {
      const savedUser = await AsyncStorage.getItem('@houlou_user');
      if (savedUser) {
        setUser(JSON.parse(savedUser));
      }
    } catch (error) {
      console.error('Erreur chargement user:', error);
    }
  };

  const loadFromSupabase = async () => {
    // Cette fonction est maintenant gérée automatiquement
    // via la synchronisation avec AuthContext
    console.log('loadFromSupabase appelé (géré par AuthContext)');
  };

  const updateUser = async (updates: Partial<User>) => {
    const newUser = { ...user, ...updates };
    setUser(newUser);
    try {
      await AsyncStorage.setItem('@houlou_user', JSON.stringify(newUser));
      console.log('✅ Utilisateur mis à jour');
    } catch (error) {
      console.error('Erreur sauvegarde user:', error);
    }
  };

  const hasPhoto = () => {
    return user.photo !== null && user.photo !== '';
  };

  return (
    <UserContext.Provider value={{ user, updateUser, hasPhoto, loadFromSupabase }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}