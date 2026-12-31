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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadUserType = async () => {
      if (userType) return;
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

  const handleLogin = async () => {
    setError(null);

    if (!userType) {
      setError('Choisis ton rôle pour continuer');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setError('Email et mot de passe sont obligatoires');
      return;
    }

    setLoading(true);
    try {
      await signIn(email, password);

      if (userType === 'coursier' && !isModeCoursier()) {
        setError('L\'espace coursier est actuellement fermé. Nous passons en mode Entrepôt.');
        await signOut();
        setLoading(false);
        return;
      }

      if (userType === 'client') navigation.navigate('MainDrawer');
      else if (userType === 'livreur') navigation.navigate('LivreurDashboard');
      else if (userType === 'coursier') navigation.navigate('CoursierDashboard');

    } catch (error: any) {
      console.error('Erreur connexion:', error);
      setError('Email ou mot de passe incorrect.');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Bouton "Réessayer" : réinitialise l'état, PAS relancer la requête
  const handleRetry = () => {
    setError(null);
    setEmail('');
    setPassword('');
    setLoading(false);
  };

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

  const getRoleInfo = () => {
    switch (userType) {
      case 'client': return { icon: '👤', label: 'Espace Client', color: '#2E7D32' };
      case 'livreur': return { icon: '🛵', label: 'Espace Livreur', color: '#FF8C42' };
      case 'coursier': return { icon: '🏃', label: 'Espace Coursier', color: '#2196F3' };
      default: return { icon: '❓', label: 'Rôle non défini', color: '#999' };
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
        <TouchableOpacity style={styles.changeRoleBtn} onPress={handleChangeRole}>
          <Text style={styles.changeRoleText}>← Changer de rôle</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.logo}>🛒</Text>
          <Text style={styles.titre}>HOULOU</Text>
          <Text style={styles.slogan}>Faire ton marché autrement</Text>
        </View>

        <View style={[styles.roleBadge, { backgroundColor: roleInfo.color + '15', borderColor: roleInfo.color }]}>
          <Text style={styles.roleBadgeIcon}>{roleInfo.icon}</Text>
          <Text style={[styles.roleBadgeText, { color: roleInfo.color }]}>
            {roleInfo.label}
          </Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            value={email}
            onChangeText={(t) => { setEmail(t); setError(null); }}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#999"
            editable={!loading}
          />

          <View style={styles.passwordContainer}>
            <TextInput
              style={styles.passwordInput}
              placeholder="Mot de passe"
              value={password}
              onChangeText={(t) => { setPassword(t); setError(null); }}
              secureTextEntry={!showPassword}
              placeholderTextColor="#999"
              editable={!loading}
            />
            <TouchableOpacity
              style={styles.eyeButton}
              onPress={() => setShowPassword(!showPassword)}
            >
              <Text style={styles.eyeIcon}>{showPassword ? '👁️' : '👁️‍🗨️'}</Text>
            </TouchableOpacity>
          </View>

          {/* ✅ ERREUR INLINE + BOUTON RÉESSAYER */}
          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>❌ {error}</Text>
              <TouchableOpacity onPress={handleRetry} style={styles.retryBtn}>
                <Text style={styles.retryBtnText}>Réessayer</Text>
              </TouchableOpacity>
            </View>
          )}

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
  changeRoleBtn: {
    alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12,
    borderRadius: 20, backgroundColor: 'white', marginBottom: 15,
    borderWidth: 1, borderColor: '#E0E0E0',
  },
  changeRoleText: { fontSize: 13, color: '#666', fontWeight: '600' },
  header: { alignItems: 'center', marginBottom: 20 },
  logo: { fontSize: 50, marginBottom: 5 },
  titre: { fontSize: 36, fontWeight: 'bold', color: '#2E7D32', letterSpacing: 2 },
  slogan: { fontSize: 14, color: '#666', marginTop: 3 },
  roleBadge: {
    flexDirection: 'row', alignSelf: 'center', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 25,
    borderWidth: 2, marginBottom: 25, gap: 8,
  },
  roleBadgeIcon: { fontSize: 18 },
  roleBadgeText: { fontSize: 14, fontWeight: 'bold' },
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
  errorBox: {
    backgroundColor: '#FFEBEE', borderRadius: 10, padding: 12, marginBottom: 10,
    borderWidth: 1, borderColor: '#FFCDD2',
  },
  errorText: { color: '#C62828', fontSize: 14, fontWeight: '600' },
  retryBtn: {
    marginTop: 8, backgroundColor: 'white', paddingVertical: 6, paddingHorizontal: 12,
    borderRadius: 8, alignSelf: 'flex-start', borderWidth: 1, borderColor: '#C62828',
  },
  retryBtnText: { color: '#C62828', fontSize: 13, fontWeight: '600' },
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