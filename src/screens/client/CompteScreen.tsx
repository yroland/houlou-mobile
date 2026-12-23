import React from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, Image 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useUser } from '../../context/UserContext';
import { useAuth } from '../../context/AuthContext';

export default function CompteScreen({ navigation }: any) {
  const { user } = useUser();
  const { signOut } = useAuth();

  const handleDeconnexion = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Se déconnecter', 
          style: 'destructive',
          onPress: async () => {
            await signOut();
            navigation.navigate('Login');
          }
        }
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      
      {/* En-tête */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Mon Compte</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Zone scrollable */}
      <ScrollView 
        style={[styles.scrollView, { height: 0 }]}
        contentContainerStyle={styles.scrollContentContainer}
        showsVerticalScrollIndicator={true}
      >
        
        {/* Profil utilisateur */}
        <View style={styles.profileCard}>
          <View style={styles.avatarContainer}>
            {user.photo ? (
              <Image source={{ uri: user.photo }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatar}>👤</Text>
            )}
          </View>
          <Text style={styles.userName}>{user.nom}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <Text style={styles.userPhone}>📞 {user.telephone}</Text>
          
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => navigation.navigate('EditProfile')}
          >
            <Text style={styles.editButtonText}>✏️ Modifier le profil</Text>
          </TouchableOpacity>
        </View>

        {/* Mes activités */}
        <Text style={styles.sectionTitle}>Mes activités</Text>
        
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
  style={styles.actionCard}
  onPress={() => navigation.navigate('Commandes')}
>
  <View style={styles.actionIconContainer}>
    <Text style={styles.actionIcon}>📦</Text>
  </View>
  <View style={styles.actionInfo}>
    <Text style={styles.actionTitle}>Mes commandes</Text>
    <Text style={styles.actionSubtitle}>Voir l'historique de mes achats</Text>
  </View>
  <Text style={styles.actionArrow}>→</Text>
</TouchableOpacity>

{/* ✅ NOUVEAU : Historique */}
<TouchableOpacity 
  style={styles.actionCard}
  onPress={() => navigation.navigate('Historique')}
>
  <View style={styles.actionIconContainer}>
    <Text style={styles.actionIcon}>🕐</Text>
  </View>
  <View style={styles.actionInfo}>
    <Text style={styles.actionTitle}>Historique</Text>
    <Text style={styles.actionSubtitle}>Commandes passées (semaine, mois, plus anciennes)</Text>
  </View>
  <Text style={styles.actionArrow}>→</Text>
</TouchableOpacity>

{/* ✅ NOUVEAU : Mon Panier */}
<TouchableOpacity 
  style={styles.actionCard}
  onPress={() => navigation.navigate('Cart')}
>
  <View style={styles.actionIconContainer}>
    <Text style={styles.actionIcon}>🛒</Text>
  </View>
  <View style={styles.actionInfo}>
    <Text style={styles.actionTitle}>Mon Panier</Text>
    <Text style={styles.actionSubtitle}>Voir mes produits en attente</Text>
  </View>
  <Text style={styles.actionArrow}>→</Text>
</TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('Favorites')}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>❤️</Text>
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Mes favoris</Text>
              <Text style={styles.actionSubtitle}>Mes produits préférés</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('Adresses')}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>📍</Text>
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Mes adresses</Text>
              <Text style={styles.actionSubtitle}>Gérer mes lieux de livraison</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </TouchableOpacity>
        </View>

        {/* Paramètres */}
        <Text style={styles.sectionTitle}>Paramètres</Text>
        
        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('Notifications')}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>🔔</Text>
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Notifications</Text>
              <Text style={styles.actionSubtitle}>Gérer mes alertes</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('AideSupport')}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>❓</Text>
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Aide & Support</Text>
              <Text style={styles.actionSubtitle}>Besoin d'assistance ?</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('Parametres')}
          >
            <View style={styles.actionIconContainer}>
              <Text style={styles.actionIcon}>⚙️</Text>
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Paramètres</Text>
              <Text style={styles.actionSubtitle}>Personnaliser mon expérience</Text>
            </View>
            <Text style={styles.actionArrow}>→</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.version}>HOULOU v1.0.0</Text>

        {/* Bouton Déconnexion */}
        <TouchableOpacity 
          style={styles.logoutButton}
          onPress={handleDeconnexion}
        >
          <Text style={styles.logoutButtonText}>🚪 Se déconnecter</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F9F6F0' 
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  backButton: { 
    fontSize: 28, 
    color: 'white', 
    fontWeight: '500' 
  },
  titre: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: 'white' 
  },
  placeholder: { 
    width: 28 
  },
  scrollView: {
    flex: 1,
  },
  scrollContentContainer: {
    padding: 15,
    paddingBottom: 50,
  },
  profileCard: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#2E7D32',
    overflow: 'hidden',
  },
  avatarImage: { 
    width: '100%', 
    height: '100%' 
  },
  avatar: { 
    fontSize: 40 
  },
  userName: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#333' 
  },
  userEmail: { 
    fontSize: 14, 
    color: '#666', 
    marginTop: 4 
  },
  userPhone: { 
    fontSize: 14, 
    color: '#666', 
    marginTop: 2 
  },
  editButton: {
    marginTop: 15,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  editButtonText: { 
    color: '#2E7D32', 
    fontWeight: '600' 
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    marginLeft: 5,
  },
  actionsContainer: { 
    marginBottom: 20 
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  actionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F9F6F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionIcon: { 
    fontSize: 20 
  },
  actionInfo: { 
    flex: 1 
  },
  actionTitle: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#333' 
  },
  actionSubtitle: { 
    fontSize: 12, 
    color: '#999', 
    marginTop: 2 
  },
  actionArrow: { 
    fontSize: 18, 
    color: '#999' 
  },
  version: {
    textAlign: 'center',
    color: '#999',
    fontSize: 12,
    marginBottom: 15,
  },
  logoutButton: {
    backgroundColor: '#FFEBEE',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFCDD2',
    marginBottom: 20,
  },
  logoutButtonText: {
    color: '#C62828',
    fontSize: 16,
    fontWeight: 'bold',
  },
});