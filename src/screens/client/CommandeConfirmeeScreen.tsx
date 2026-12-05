import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Image // ✅ Image importée
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useCart } from '../../context/CartContext';
import { useSupabase } from '../../context/SupabaseContext';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { generateCommandeReference } from '../../utils/generateCommandeId';

type Props = {
  navigation: any;
  route: any;
};

export default function CommandeConfirmeeScreen({ navigation, route }: Props) {
const { adresse, telephone, total, instructions, modePaiement, codeLivraison, latitude, longitude } = route.params;
  const { items, clearCart } = useCart();
  const { createCommandeWithItems, getNextSequence } = useSupabase(); 
  const { user: authUser } = useAuth();
  const { user } = useUser();

  const [isSaving, setIsSaving] = useState(true);
  const [commandeId, setCommandeId] = useState<number | null>(null);
  const [commandeReference, setCommandeReference] = useState<string | null>(null); 

  const [itemsSnapshot] = useState(items);
  const userId = authUser?.id || '00000000-0000-0000-0000-000000000001';

  useEffect(() => {
    saveCommande();
  }, []);

      const saveCommande = async () => {
    try {
      console.log("📦 Sauvegarde de la commande dans Supabase...");

      // 1. On vérifie que le panier n'est pas vide
      if (!itemsSnapshot || itemsSnapshot.length === 0) {
        throw new Error("Le panier est vide.");
      }

      const sequence = await getNextSequence();
      const nomClient = user?.nom || authUser?.nom || 'Client';
      const reference = generateCommandeReference(nomClient, sequence);

      const commande = {
        user_id: userId,
        adresse: adresse,
        telephone: telephone,
        total: total,
        status: 'en_attente',
        instructions: instructions || '',
        mode_paiement: modePaiement || 'Livraison',
        reference: reference,
        code_livraison: codeLivraison,
        // ✅ On enregistre la position GPS du client en BDD !
        latitude: latitude,
        longitude: longitude,
      };
      
      const result = await createCommandeWithItems(commande, itemsSnapshot);
      setCommandeId(result.id);
      setCommandeReference(reference);
      console.log("✅ Commande sauvegardée avec ID:", result.id, "Réf:", reference);

      clearCart();
    } catch (error: any) {
      console.error("❌ Erreur sauvegarde:", error);
      
      // ✅ Gestion propre du bug HTTP 409 (Clé étrangère)
      if (error.message?.includes('foreign key constraint') || error.message?.includes('409')) {
        Alert.alert(
          'Produit indisponible', 
          'Un ou plusieurs produits de votre panier ne sont plus disponibles dans notre catalogue. Veuillez vider votre panier et recommencer.',
          [{ text: 'Retour au panier', onPress: () => navigation.navigate('Cart') }]
        );
      } else {
        Alert.alert('Erreur', 'Impossible d\'enregistrer la commande. Veuillez réessayer.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  if (isSaving) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Enregistrement de la commande...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>✅</Text>
          <Text style={styles.successTitle}>Commande confirmée !</Text>
          {commandeReference && (
            <Text style={styles.orderNumber}>📋 {commandeReference}</Text>
          )}
        </View>

        <View style={styles.messageContainer}>
          <Text style={styles.messageText}>
            Votre commande a été passée avec succès ! 🎉
          </Text>
          <Text style={styles.messageSubText}>
            Un livreur sera chez vous dans les plus brefs délais.
          </Text>
        </View>

                {/* ✅ ENCART CODE DE LIVRAISON */}
        {codeLivraison && (
          <View style={styles.pinContainer}>
            <Text style={styles.pinTitle}>🔐 Votre code de livraison</Text>
            <Text style={styles.pinSubtitle}>
              Transmettez ce code à votre livreur uniquement lorsque vous aurez reçu votre commande.
            </Text>
            <View style={styles.pinCodeBox}>
              <Text style={styles.pinCodeText}>{codeLivraison}</Text>
            </View>
          </View>
        )}

        <View style={styles.recapContainer}>
          <Text style={styles.recapTitle}>📋 Récapitulatif</Text>
          
          <View style={styles.recapRow}>
            <Text style={styles.recapLabel}>📦 Total</Text>
            <Text style={styles.recapValue}>{total.toLocaleString()} FCFA</Text>
          </View>
          
          <View style={styles.recapRow}>
            <Text style={styles.recapLabel}>📍 Adresse</Text>
            <Text style={styles.recapValue}>{adresse}</Text>
          </View>
          
          <View style={styles.recapRow}>
            <Text style={styles.recapLabel}>📞 Téléphone</Text>
            <Text style={styles.recapValue}>{telephone}</Text>
          </View>

          {modePaiement && (
            <View style={styles.recapRow}>
              <Text style={styles.recapLabel}>💳 Paiement</Text>
              <Text style={styles.recapValue}>{modePaiement}</Text>
            </View>
          )}

          {instructions && instructions.trim() !== '' && (
            <View style={styles.recapRow}>
              <Text style={styles.recapLabel}>📝 Repère</Text>
              <Text style={styles.recapValue}>{instructions}</Text>
            </View>
          )}
        </View>

        <View style={styles.recapContainer}>
          <Text style={styles.recapTitle}>🛒 Articles commandés</Text>
          {itemsSnapshot.map((item) => {
            const isUrl = item.image?.startsWith('http');
            return (
              <View key={item.id} style={styles.recapRow}>
                <View style={styles.itemLeftContainer}>
                  {/* ✅ CORRECTION : Affichage Image ou Emoji */}
                  <View style={styles.itemImageWrapper}>
                    {isUrl ? (
                      <Image source={{ uri: item.image }} style={styles.itemImage} resizeMode="cover" />
                    ) : (
                      <Text style={styles.itemEmoji}>{item.image}</Text>
                    )}
                  </View>
                  <Text style={styles.itemLabel}>
                    {item.name} x{item.quantity}
                  </Text>
                </View>
                <Text style={styles.recapValue}>{item.price}</Text>
              </View>
            );
          })}
        </View>

        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>💡 Conseils</Text>
          <Text style={styles.tipsText}>• Restez disponible pour recevoir votre commande</Text>
          <Text style={styles.tipsText}>• Préparez le montant exact si vous payez à la livraison</Text>
          <Text style={styles.tipsText}>• Vous pouvez suivre votre commande dans "Mes commandes" 📦</Text>
        </View>

        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.primaryButton}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.primaryButtonText}>🏠 Retour à l'accueil</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={() => {
              if (commandeId) {
                navigation.navigate('SuiviCommande', { commandeId });
              } else {
                navigation.navigate('Commandes');
              }
            }}
          >
            <Text style={styles.secondaryButtonText}>📦 Suivre ma commande</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },
  scrollContent: { flexGrow: 1, padding: 20, alignItems: 'center' },
  iconContainer: { alignItems: 'center', marginTop: 30, marginBottom: 20 },
  icon: { fontSize: 80, marginBottom: 10 },
  successTitle: { fontSize: 28, fontWeight: 'bold', color: '#2E7D32' },
  orderNumber: { fontSize: 16, color: '#FF8C42', fontWeight: '600', marginTop: 5 },
  messageContainer: { backgroundColor: 'white', borderRadius: 15, padding: 20, marginBottom: 20, alignItems: 'center', width: '100%' },
  messageText: { fontSize: 18, fontWeight: '600', color: '#333', textAlign: 'center' },
  messageSubText: { fontSize: 14, color: '#666', marginTop: 8, textAlign: 'center' },
  recapContainer: { backgroundColor: 'white', borderRadius: 15, padding: 20, marginBottom: 20, width: '100%' },
  recapTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  recapRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#F5F5F5' },
  recapLabel: { fontSize: 14, color: '#666', flex: 1 },
  recapValue: { fontSize: 14, fontWeight: '500', color: '#333', textAlign: 'right', marginLeft: 10 },
  
  // ✅ Nouveaux styles pour les articles
  itemLeftContainer: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  itemImageWrapper: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#F9F6F0', justifyContent: 'center', alignItems: 'center',
    marginRight: 10, overflow: 'hidden', // Important pour que l'image respecte les bords arrondis
  },
  itemImage: { width: '100%', height: '100%' },
  itemEmoji: { fontSize: 20 },
  itemLabel: { fontSize: 14, color: '#666', flex: 1 },

  tipsContainer: { backgroundColor: '#FFF3E0', borderRadius: 15, padding: 20, marginBottom: 20, width: '100%' },
  tipsTitle: { fontSize: 16, fontWeight: 'bold', color: '#E65100', marginBottom: 10 },
  tipsText: { fontSize: 14, color: '#BF360C', marginBottom: 6 },
  actionsContainer: { width: '100%', marginTop: 10 },
  primaryButton: { backgroundColor: '#2E7D32', padding: 15, borderRadius: 12, alignItems: 'center', marginBottom: 10 },
  primaryButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  secondaryButton: { backgroundColor: 'white', padding: 15, borderRadius: 12, alignItems: 'center', borderWidth: 2, borderColor: '#FF8C42' },
  secondaryButtonText: { color: '#FF8C42', fontSize: 16, fontWeight: 'bold' },

    // ✅ Styles pour l'encart Code PIN
  pinContainer: {
    backgroundColor: '#FFF3E0', borderRadius: 15, padding: 20, 
    marginBottom: 20, alignItems: 'center', width: '100%',
    borderWidth: 2, borderColor: '#FF8C42', borderStyle: 'dashed',
  },
  pinTitle: { fontSize: 18, fontWeight: 'bold', color: '#E65100', marginBottom: 5 },
  pinSubtitle: { fontSize: 13, color: '#BF360C', textAlign: 'center', marginBottom: 15 },
  pinCodeBox: { 
    backgroundColor: 'white', paddingHorizontal: 30, paddingVertical: 10, 
    borderRadius: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.1, shadowRadius: 3, elevation: 2 
  },
  pinCodeText: { fontSize: 36, fontWeight: 'bold', color: '#FF8C42', letterSpacing: 10 },
});