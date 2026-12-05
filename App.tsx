import 'react-native-gesture-handler';
import React, { useEffect, useRef } from 'react'; 
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { syncModeFromSupabase } from './src/utils/config';

// Providers
import { ToastProvider } from './src/components/Toast';
import { CartProvider } from './src/context/CartContext';
import { FavoriteProvider } from './src/context/FavoriteContext';
import { LivreurProvider } from './src/context/LivreurContext';
import { CoursierProvider } from './src/context/CoursierContext';
import { SupabaseProvider } from './src/context/SupabaseContext';
import { UserProvider } from './src/context/UserContext';
import { AuthProvider, useAuth } from './src/context/AuthContext'; 
import { NotificationsProvider } from './src/context/NotificationsContext';

// Drawer custom
import CustomDrawer from './src/components/CustomDrawer';

// Écrans Auth
import WelcomeScreen from './src/screens/auth/WelcomeScreen';
import LoginScreen from './src/screens/auth/LoginScreen';
import RegisterScreen from './src/screens/auth/RegisterScreen';

// Écrans Client
import HomeScreen from './src/screens/client/HomeScreen';
import CartScreen from './src/screens/client/CartScreen';
import ProductDetailScreen from './src/screens/client/ProductDetailScreen';
import FavoritesScreen from './src/screens/client/FavoritesScreen';
import CategoryScreen from './src/screens/client/CategoryScreen';
import ConfirmationCommandeScreen from './src/screens/client/ConfirmationCommandeScreen';
import CommandeConfirmeeScreen from './src/screens/client/CommandeConfirmeeScreen';
import CommandesScreen from './src/screens/client/CommandesScreen';
import CommandeDetailScreen from './src/screens/client/CommandeDetailScreen';
import HistoriqueScreen from './src/screens/client/HistoriqueScreen';
import SuiviCommandeScreen from './src/screens/client/SuiviCommandeScreen';
import CompteScreen from './src/screens/client/CompteScreen';
import EditProfileScreen from './src/screens/client/EditProfileScreen';
import AdressesScreen from './src/screens/client/AdressesScreen';
import NotificationsScreen from './src/screens/client/NotificationsScreen';
import AideSupportScreen from './src/screens/client/AideSupportScreen';
import ParametresScreen from './src/screens/client/ParametresScreen';
import SearchScreen from './src/screens/client/SearchScreen';
import PanierDetailScreen from './src/screens/client/PanierDetailScreen';
import PartenaireDetailScreen from './src/screens/client/PartenaireDetailScreen';
import PromoDetailScreen from './src/screens/client/PromoDetailScreen';
import ProductListScreen from './src/screens/client/ProductListScreen';
import PartenairesScreen from './src/screens/client/PartenairesScreen'; 

// Écrans Livreur
import LivreurDashboardScreen from './src/screens/livreur/LivreurDashboardScreen';
import LivreurOrdersScreen from './src/screens/livreur/LivreurOrdersScreen';
import LivreurTrackingScreen from './src/screens/livreur/LivreurTrackingScreen';
import LivreurHistoryScreen from './src/screens/livreur/LivreurHistoryScreen';
import LivreurProfileScreen from './src/screens/livreur/LivreurProfileScreen';

// Écrans Coursier
import CoursierDashboardScreen from './src/screens/coursier/CoursierDashboardScreen';
import CoursierCoursesScreen from './src/screens/coursier/CoursierCoursesScreen';
import CoursierCourseDetailScreen from './src/screens/coursier/CoursierCourseDetailScreen';
import CoursierHistoryScreen from './src/screens/coursier/CoursierHistoryScreen';
import CoursierProfileScreen from './src/screens/coursier/CoursierProfileScreen';

const Stack = createStackNavigator();
const Drawer = createDrawerNavigator();

// ============ STACK PRINCIPAL CLIENT ============
function MainStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="Cart" component={CartScreen} />
      <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
      <Stack.Screen name="Favorites" component={FavoritesScreen} />
      <Stack.Screen name="Category" component={CategoryScreen} />
      <Stack.Screen name="Search" component={SearchScreen} />
      <Stack.Screen name="ConfirmationCommande" component={ConfirmationCommandeScreen} />
      <Stack.Screen name="CommandeConfirmee" component={CommandeConfirmeeScreen} />
      <Stack.Screen name="Commandes" component={CommandesScreen} />
      <Stack.Screen name="CommandeDetail" component={CommandeDetailScreen} />
      <Stack.Screen name="Historique" component={HistoriqueScreen} />
      <Stack.Screen name="SuiviCommande" component={SuiviCommandeScreen} />
      <Stack.Screen name="Compte" component={CompteScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="Adresses" component={AdressesScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="AideSupport" component={AideSupportScreen} />
      <Stack.Screen name="Parametres" component={ParametresScreen} />
      <Stack.Screen name="PanierDetail" component={PanierDetailScreen} />
      <Stack.Screen name="PartenaireDetail" component={PartenaireDetailScreen} />
      <Stack.Screen name="Partenaires" component={PartenairesScreen} />
      <Stack.Screen name="ProductList" component={ProductListScreen} />
      <Stack.Screen name="PromoDetail" component={PromoDetailScreen} />
    </Stack.Navigator>
  );
}

// ============ DRAWER PRINCIPAL ============
function MainDrawer() {
  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawer {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: { width: 300 },
      }}
    >
      <Drawer.Screen name="MainStack" component={MainStack} />
    </Drawer.Navigator>
  );
}

// ============ NAVIGATEUR RACINE (Gère la redirection auto SEULEMENT à la déconnexion) ============
function RootNavigator() {
  const { user } = useAuth(); 
  const navigationRef = useRef<any>(null);
  const wasLoggedIn = useRef(false); // ✅ Mémorise si on était connecté

  useEffect(() => {
    // Si on a un utilisateur, on note qu'on est connecté
    if (user) {
      wasLoggedIn.current = true;
    } 
    // Si on n'a plus d'utilisateur MAIS qu'on était connecté (déconnexion)
    else if (!user && wasLoggedIn.current) {
      console.log("🚪 Déconnexion détectée, redirection vers Login...");
      if (navigationRef.current) {
        navigationRef.current.reset({
          index: 0,
          routes: [{ name: 'Login' }],
        });
      }
      wasLoggedIn.current = false; // On réinitialise
    }
  }, [user]);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        screenOptions={{ headerShown: false }}
        initialRouteName="Welcome" // ✅ On démarre TOUJOURS sur Welcome
      >
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Register" component={RegisterScreen} />

        <Stack.Screen name="MainDrawer" component={MainDrawer} />

        <Stack.Screen name="LivreurDashboard" component={LivreurDashboardScreen} />
        <Stack.Screen name="LivreurOrders" component={LivreurOrdersScreen} />
        <Stack.Screen name="LivreurTracking" component={LivreurTrackingScreen} />
        <Stack.Screen name="LivreurHistory" component={LivreurHistoryScreen} />
        <Stack.Screen name="LivreurProfile" component={LivreurProfileScreen} />

        <Stack.Screen name="CoursierDashboard" component={CoursierDashboardScreen} />
        <Stack.Screen name="CoursierCourses" component={CoursierCoursesScreen} />
        <Stack.Screen name="CoursierCourseDetail" component={CoursierCourseDetailScreen} />
        <Stack.Screen name="CoursierHistory" component={CoursierHistoryScreen} />
        <Stack.Screen name="CoursierProfile" component={CoursierProfileScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// ============ APP PRINCIPAL ============
export default function App() {

  const [isReady, setIsReady] = React.useState(false);

  React.useEffect(() => {
    const init = async () => {
      await syncModeFromSupabase();
      setIsReady(true);
    };
    init();
  }, []);

  if (!isReady) return null; // Ou un écran de chargement
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <NotificationsProvider>
            <UserProvider>
              <SupabaseProvider>
                <FavoriteProvider>
                  <CartProvider>
                    <LivreurProvider>
                      <CoursierProvider>
                        <RootNavigator /> 
                      </CoursierProvider>
                    </LivreurProvider>
                  </CartProvider>
                </FavoriteProvider>
              </SupabaseProvider>
            </UserProvider>
          </NotificationsProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}