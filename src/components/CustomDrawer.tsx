import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image,
  Alert,
} from 'react-native';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUser } from '../context/UserContext';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useFavorites } from '../context/FavoriteContext';
import { lightHaptic } from '../utils/haptics';

export default function CustomDrawer(props: any) {
  const { user } = useUser();
  const { signOut } = useAuth();
  const { getItemCount } = useCart();
  const { getFavoritesCount } = useFavorites();
  const insets = useSafeAreaInsets();

  const handleNavigate = (screen: string) => {
    lightHaptic();
    props.navigation.closeDrawer();
    props.navigation.navigate('MainStack', { screen });
  };

  const handleLogout = () => {
    lightHaptic();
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
            props.navigation.closeDrawer();
            props.navigation.navigate('Login');
          },
        },
      ]
    );
  };

  const menuItems = [
    { icon: '🏠', label: 'Accueil', screen: 'Home' },
    { icon: '🤝', label: 'Nos partenaires', screen: 'Partenaires' },
    { icon: '❤️', label: 'Mes favoris', screen: 'Favorites', badge: getFavoritesCount() },
    { icon: '🛒', label: 'Mon panier', screen: 'Cart', badge: getItemCount() },
    { icon: '📦', label: 'Mes commandes', screen: 'Commandes' },
    { icon: '🕐', label: 'Historique', screen: 'Historique' },
    { icon: '📍', label: 'Mes adresses', screen: 'Adresses' },
    { icon: '🔔', label: 'Notifications', screen: 'Notifications' },
    { icon: '❓', label: 'Aide & Support', screen: 'AideSupport' },
    { icon: '⚙️', label: 'Paramètres', screen: 'Parametres' },
  ];

  return (
    <View style={styles.container}>
      {/* HEADER du Drawer avec profil user */}
      <View style={[styles.header, { paddingTop: insets.top + 20 }]}>
        <TouchableOpacity
          style={styles.profileSection}
          onPress={() => handleNavigate('Compte')}
        >
          <View style={styles.avatarContainer}>
            {user.photo ? (
              <Image source={{ uri: user.photo }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarEmoji}>👤</Text>
            )}
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {user.nom || 'Utilisateur'}
            </Text>
            <Text style={styles.userEmail} numberOfLines={1}>
              {user.email || 'email@exemple.com'}
            </Text>
            {user.telephone && (
              <Text style={styles.userPhone}>📞 {user.telephone}</Text>
            )}
          </View>
        </TouchableOpacity>
      </View>

      {/* MENU ITEMS */}
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.menuContainer}
      >
        {menuItems.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.menuItem}
            onPress={() => handleNavigate(item.screen)}
          >
            <Text style={styles.menuIcon}>{item.icon}</Text>
            <Text style={styles.menuLabel}>{item.label}</Text>
            {item.badge && item.badge > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{item.badge}</Text>
              </View>
            ) : (
              <Text style={styles.menuArrow}>›</Text>
            )}
          </TouchableOpacity>
        ))}

        {/* ✅ SECTION ESPACES PRO */}
        <View style={styles.divider} />
        <Text style={styles.sectionLabel}>ESPACES PRO</Text>

        <TouchableOpacity
          style={styles.proItem}
          onPress={() => {
            lightHaptic();
            props.navigation.closeDrawer();
            props.navigation.navigate('LivreurDashboard');
          }}
        >
          <Text style={styles.proIcon}>🛵</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.proTitle}>Espace Livreur</Text>
            <Text style={styles.proSubtitle}>Gérer mes livraisons</Text>
          </View>
          <Text style={styles.proArrow}>→</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.proItem}
          onPress={() => {
            lightHaptic();
            props.navigation.closeDrawer();
            props.navigation.navigate('CoursierDashboard');
          }}
        >
          <Text style={styles.proIcon}>🏃</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.proTitle}>Espace Coursier</Text>
            <Text style={styles.proSubtitle}>Voir les courses au marché</Text>
          </View>
          <Text style={styles.proArrow}>→</Text>
        </TouchableOpacity>

        <View style={styles.divider} />

        <View style={styles.versionContainer}>
          <Text style={styles.versionText}>HOULOU v1.0.0</Text>
          <Text style={styles.versionSubtext}>Faire ton marché autrement</Text>
        </View>
      </DrawerContentScrollView>

      {/* FOOTER : Bouton déconnexion */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 15) }]}>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutIcon}>🚪</Text>
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  header: {
    backgroundColor: '#2E7D32',
    paddingBottom: 25,
    paddingHorizontal: 20,
    borderBottomRightRadius: 30,
  },
  profileSection: { flexDirection: 'row', alignItems: 'center' },
  avatarContainer: {
    width: 65, height: 65, borderRadius: 33,
    backgroundColor: 'white',
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#FF8C42',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarEmoji: { fontSize: 32 },
  userInfo: { flex: 1, marginLeft: 15 },
  userName: { fontSize: 18, fontWeight: 'bold', color: 'white', marginBottom: 3 },
  userEmail: { fontSize: 13, color: 'rgba(255,255,255,0.85)' },
  userPhone: { fontSize: 12, color: 'rgba(255,255,255,0.75)', marginTop: 2 },

  menuContainer: { paddingTop: 10 },
  menuItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: 20,
    marginHorizontal: 10, borderRadius: 12, marginBottom: 2,
  },
  menuIcon: { fontSize: 22, marginRight: 15, width: 30 },
  menuLabel: { flex: 1, fontSize: 15, color: '#333', fontWeight: '500' },
  menuArrow: { fontSize: 22, color: '#CCC' },
  badge: {
    backgroundColor: '#FF8C42', borderRadius: 10,
    minWidth: 22, height: 22,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
  },
  badgeText: { color: 'white', fontSize: 12, fontWeight: 'bold' },

  divider: {
    height: 1, backgroundColor: '#E0E0E0',
    marginVertical: 15, marginHorizontal: 20,
  },

  // ✅ Espaces pro
  sectionLabel: {
    fontSize: 11,
    color: '#999',
    fontWeight: '700',
    letterSpacing: 1,
    marginHorizontal: 20,
    marginBottom: 8,
    marginTop: 5,
  },
  proItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F7FF',
    marginHorizontal: 15,
    marginBottom: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBDEFB',
  },
  proIcon: { fontSize: 24, marginRight: 12 },
  proTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  proSubtitle: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
  },
  proArrow: {
    fontSize: 18,
    color: '#2196F3',
    fontWeight: 'bold',
  },

  versionContainer: { alignItems: 'center', paddingVertical: 10 },
  versionText: { fontSize: 13, color: '#999', fontWeight: '600' },
  versionSubtext: { fontSize: 11, color: '#BBB', fontStyle: 'italic', marginTop: 2 },

  footer: {
    borderTopWidth: 1, borderTopColor: '#E0E0E0',
    paddingTop: 15, paddingHorizontal: 20,
    backgroundColor: 'white',
  },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: '#FFEBEE', paddingVertical: 14, borderRadius: 12,
    borderWidth: 1, borderColor: '#FFCDD2',
  },
  logoutIcon: { fontSize: 18, marginRight: 8 },
  logoutText: { color: '#C62828', fontSize: 15, fontWeight: 'bold' },
});