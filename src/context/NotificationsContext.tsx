import React, {
  createContext, useContext, useState, useEffect, useCallback
} from 'react';
import { supabaseFetch } from './SupabaseContext';
import { useAuth } from './AuthContext';
import {
  registerForPushNotifications,
  addNotificationReceivedListener,
  addNotificationResponseListener,
  sendPushNotification,
  sendLocalNotification,
  clearAllNotifications,
} from '../utils/notificationsService';

type NotificationsContextType = {
  pushToken: string | null;
  isRegistered: boolean;
  sendNotifToLivreur: (livreurUserId: string, title: string, body: string, data?: any) => Promise<boolean>;
  sendNotifToClient: (clientPushToken: string, title: string, body: string, data?: any) => Promise<boolean>;
  sendLocalNotif: (title: string, body: string, data?: any) => Promise<void>;
  clearAll: () => Promise<void>;
};

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const { user: authUser } = useAuth();
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [isRegistered, setIsRegistered] = useState(false);

  // ============ ENREGISTREMENT AU DÉMARRAGE ============
  useEffect(() => {
    const init = async () => {
      try {
        const token = await registerForPushNotifications();
        if (token) {
          setPushToken(token);
          setIsRegistered(true);

          // Sauvegarder dans Supabase selon le type d'utilisateur
          if (authUser?.id && authUser?.userType) {
            if (authUser.userType === 'livreur') {
              await supabaseFetch(`livreurs?user_id=eq.${authUser.id}`, {
                method: 'PATCH',
                headers: { 'Prefer': 'return=minimal' },
                body: JSON.stringify({ push_token: token }),
              });
              console.log('✅ Push token sauvegardé (livreur)');
            }
            // Pour les clients, on stocke dans les metadata Auth
            // ou dans la table 'commandes' au moment de la commande
          }
        }
      } catch (err: any) {
        console.error('❌ Erreur init notifications:', err.message);
      }
    };

    if (authUser?.id) {
      init();
    }
  }, [authUser?.id, authUser?.userType]);

  // ============ LISTENERS ============
  useEffect(() => {
    // Notification reçue quand l'app est ouverte
    const receivedSub = addNotificationReceivedListener((notification) => {
      console.log('📬 Notification reçue:', notification.request.content.title);
    });

    // Clic sur une notification
    const responseSub = addNotificationResponseListener((response) => {
      const data = response.notification.request.content.data;
      console.log('👆 Clic notification:', data);
      // On peut naviguer vers un écran spécifique ici
    });

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, []);

  // ============ ENVOYER À UN LIVREUR ============
  const sendNotifToLivreur = useCallback(async (
    livreurUserId: string,
    title: string,
    body: string,
    data?: any
  ): Promise<boolean> => {
    try {
      // Récupérer le push_token du livreur
      const livreurs = await supabaseFetch(
        `livreurs?select=push_token&user_id=eq.${livreurUserId}`
      );

      if (!livreurs || livreurs.length === 0 || !livreurs[0].push_token) {
        console.log('⚠️ Pas de push_token pour ce livreur');
        return false;
      }

      return await sendPushNotification(livreurs[0].push_token, title, body, data);
    } catch (err: any) {
      console.error('❌ Erreur envoi livreur:', err.message);
      return false;
    }
  }, []);

  // ============ ENVOYER À UN CLIENT ============
  const sendNotifToClient = useCallback(async (
    clientPushToken: string,
    title: string,
    body: string,
    data?: any
  ): Promise<boolean> => {
    return await sendPushNotification(clientPushToken, title, body, data);
  }, []);

  // ============ NOTIFICATION LOCALE ============
  const sendLocalNotif = useCallback(async (
    title: string,
    body: string,
    data?: any
  ): Promise<void> => {
    await sendLocalNotification(title, body, data);
  }, []);

  // ============ CLEAR ============
  const clearAll = useCallback(async () => {
    await clearAllNotifications();
  }, []);

  return (
    <NotificationsContext.Provider value={{
      pushToken,
      isRegistered,
      sendNotifToLivreur,
      sendNotifToClient,
      sendLocalNotif,
      clearAll,
    }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationsProvider');
  }
  return context;
}