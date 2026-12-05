import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../../context/AuthContext';
import { lightHaptic } from '../../utils/haptics';
import { isModeCoursier } from '../../utils/config';

export default function LoginScreen({ navigation, route }: any) {
  const { signIn, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [userType, setUserType] = useState<string | null>(route?.params?.userType || null);

  // ============ CHARGEMENT DU RÔLE MÉMORISÉ ============
  useEffect(() => {
    const loadUserType = async () => {
      if (userType) return; // Déjà passé en paramètre
      try {
        const saved = await AsyncStorage.getItem('@houlou_userType');
        if (saved) {
          setUserType(saved);
          console.log('👤 Rôle mémorisé:', saved);
        }
      } catch (err) {
        console.error('❌ Erreur chargement rôle:', err);
      }
    };
    loadUserType();
  }, []);

    // ============ SE CONNECTER ============
  const handleLogin = async () => {
    if (!userType) {
      Alert.alert('Info', 'Choisis ton rôle pour continuer');
      navigation.navigate('Welcome');
      return;
    }
    if (!email.trim() || !password.trim()) {
      Alert.alert('Erreur', 'Email et mot de passe sont obligatoires');
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);
            
      // ✅ SÉCURITÉ : Si le mode entrepôt est actif, on interdit la connexion coursier
      if (userType === 'coursier' && !isModeCoursier()) {
        Alert.alert('Information', 'L\'espace coursier est actuellement fermé. Nous passons en mode Entrepôt.');
        await signOut(); // Déconnecte l'utilisateur
        setLoading(false);
        return;
      }

      // ✅ Navigation propre (sans doublon)
      if (userType === 'client') navigation.navigate('MainDrawer');
      else if (userType === 'livreur') navigation.navigate('LivreurDashboard');
      else if (userType === 'coursier') navigation.navigate('CoursierDashboard');
      
    } catch (error: any) {
      console.error('Erreur connexion:', error);
      Alert.alert('Erreur', 'Email ou mot de passe incorrect');
    } finally {
      setLoading(false);
    }
  };

  // ============ CHANGER DE RÔLE ============
  const handleChangeRole = () => {
    lightHaptic();
    Alert.alert(
      '🔄 Changer de rôle',
      'Vous allez revenir à l\'écran de choix du rôle.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Continuer',
          onPress: async () => {
            await AsyncStorage.removeItem('@houlou_userType');
            navigation.navigate('Welcome');
          },
        },
      ]
    );
  };

  // ============ INFOS DU RÔLE ============
  const getRoleInfo = () => {
    switch (userType) {
      case 'client':
        return { icon: '👤', label: 'Espace Client', color: '#2E7D32' };
      case 'livreur':
        return { icon: '🛵', label: 'Espace Livreur', color: '#FF8C42' };
      case 'coursier':
        return { icon: '🏃', label: 'Espace Coursier', color: '#2196F3' };
      default:
        return { icon: '❓', label: 'Rôle non défini', color: '#999' };
    }
  };

  const roleInfo = getRoleInfo();

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* CHANGER DE RÔLE */}
        <TouchableOpacity style={styles.changeRoleBtn} onPress={handleChangeRole}>
          <Text style={styles.changeRoleText}>← Changer de rôle</Text>
        </TouchableOpacity>

        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>🛒</Text>
          <Text style={styles.titre}>HOULOU</Text>
          <Text style={styles.slogan}>Faire ton marché autrement</Text>
        </View>

        {/* BADGE DU RÔLE */}
        <View style={[styles.roleBadge, { backgroundColor: roleInfo.color + '15', borderColor: roleInfo.color }]}>
          <Text style={styles.roleBadgeIcon}>{roleInfo.icon}</Text>
          <Text style={[styles.roleBadgeText, { color: roleInfo.color }]}>
            {roleInfo.label}
          </Text>
        </View>

        {/* FORMULAIRE */}
        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#999"
          />

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Mot de passe"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.eyeIcon}>
                {showPassword ? '👁️' : '👁️‍🗨️'}
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.forgotPassword}>
            <Text style={styles.forgotPasswordText}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.loginButton, (!userType || loading) && styles.loginButtonDisabled]}
            disabled={!userType || loading}
            onPress={handleLogin}
          >
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text style={styles.loginButtonText}>Se connecter</Text>
            )}
          </TouchableOpacity>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.registerButton}
            onPress={() => navigation.navigate('Register', { userType })}
          >
            <Text style={styles.registerButtonText}>Créer un compte</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.legal}>
          En continuant, vous acceptez nos conditions d'utilisation
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  scrollContainer: { flexGrow: 1, padding: 20, paddingTop: 10, paddingBottom: 20 },

  // CHANGER DE RÔLE
  changeRoleBtn: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: 'white',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  changeRoleText: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },

  // HEADER
  header: { alignItems: 'center', marginBottom: 20 },
  logo: { fontSize: 50, marginBottom: 5 },
  titre: { fontSize: 36, fontWeight: 'bold', color: '#2E7D32', letterSpacing: 2 },
  slogan: { fontSize: 14, color: '#666', marginTop: 3 },

  // BADGE RÔLE
  roleBadge: {
    flexDirection: 'row',
    alignSelf: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 25,
    borderWidth: 2,
    marginBottom: 25,
    gap: 8,
  },
  roleBadgeIcon: { fontSize: 18 },
  roleBadgeText: {
    fontSize: 14,
    fontWeight: 'bold',
  },

  // FORMULAIRE
  form: { marginTop: 5 },
  input: {
    backgroundColor: 'white', borderRadius: 10, padding: 12, marginBottom: 10,
    fontSize: 15, borderWidth: 1, borderColor: '#E0E0E0',
  },
  passwordContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'white',
    borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#E0E0E0',
  },
  passwordInput: { flex: 1, padding: 12, fontSize: 15 },
  eyeButton: { paddingHorizontal: 12, paddingVertical: 10 },
  eyeIcon: { fontSize: 20 },

  forgotPassword: { alignSelf: 'flex-end', marginBottom: 12 },
  forgotPasswordText: { color: '#FF8C42', fontSize: 13 },

  loginButton: {
    backgroundColor: '#2E7D32', borderRadius: 10, padding: 13,
    alignItems: 'center', marginBottom: 10,
  },
  loginButtonDisabled: { backgroundColor: '#A5D6A7' },
  loginButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: '#E0E0E0' },
  dividerText: { marginHorizontal: 10, color: '#999', fontSize: 13 },

  registerButton: {
    backgroundColor: 'white', borderRadius: 10, padding: 13,
    alignItems: 'center', borderWidth: 2, borderColor: '#2E7D32',
  },
  registerButtonText: { color: '#2E7D32', fontSize: 16, fontWeight: 'bold' },

  legal: { textAlign: 'center', color: '#999', fontSize: 11, marginTop: 15 },
});