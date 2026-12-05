import React from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightHaptic } from '../../utils/haptics';
import { isModeCoursier } from '../../utils/config';

export default function WelcomeScreen({ navigation }: any) {
  // ============ CHOISIR UN RÔLE ============
  const handleChooseRole = async (role: 'client' | 'livreur' | 'coursier') => {
    lightHaptic();
    try {
      await AsyncStorage.setItem('@houlou_userType', role);
      console.log('👤 Rôle choisi:', role);
      navigation.navigate('Login', { userType: role });
    } catch (err) {
      console.error('❌ Erreur sauvegarde rôle:', err);
    }
  };

   const allRoles = [
    {
      id: 'client',
      icon: '👤',
      title: 'Client',
      description: 'Je fais mes courses',
      color: '#2E7D32',
    },
    {
      id: 'livreur',
      icon: '🛵',
      title: 'Livreur',
      description: 'Je livre les commandes',
      color: '#FF8C42',
    },
    {
      id: 'coursier',
      icon: '🏃',
      title: 'Coursier',
      description: 'Je fais les courses au marché',
      color: '#2196F3',
    },
  ];

  // ✅ Filtrage : On ne garde le coursier que si on est en mode COURSIER
  const roles = allRoles.filter(role => 
    role.id !== 'coursier' || isModeCoursier()
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <Text style={styles.logo}>🛒</Text>
          <Text style={styles.titre}>HOULOU</Text>
          <Text style={styles.slogan}>Faire ton marché autrement</Text>
          <Text style={styles.sloganAdjoukrou}>mɔ́ jɛ̀lɛ̀</Text>
        </View>

        {/* TITRE SECTION */}
        <Text style={styles.question}>Je suis :</Text>

        {/* 3 CARTES DE RÔLE */}
        <View style={styles.rolesContainer}>
          {roles.map((role) => (
            <TouchableOpacity
              key={role.id}
              style={[styles.roleCard, { borderColor: role.color }]}
              activeOpacity={0.8}
              onPress={() => handleChooseRole(role.id as any)}
            >
              <View style={[styles.roleIconContainer, { backgroundColor: role.color + '15' }]}>
                <Text style={styles.roleIcon}>{role.icon}</Text>
              </View>

              <View style={styles.roleContent}>
                <Text style={[styles.roleTitle, { color: role.color }]}>
                  {role.title}
                </Text>
                <Text style={styles.roleDescription}>
                  {role.description}
                </Text>
              </View>

              <View style={[styles.roleArrow, { backgroundColor: role.color }]}>
                <Text style={styles.roleArrowText}>→</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* FOOTER */}
        <Text style={styles.footer}>
          Version 1.0.0 · © HOULOU 2026
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9F6F0',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 30,
    paddingBottom: 30,
  },

  // HEADER
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    fontSize: 60,
    marginBottom: 10,
  },
  titre: {
    fontSize: 42,
    fontWeight: 'bold',
    color: '#2E7D32',
    letterSpacing: 2,
    marginBottom: 8,
  },
  slogan: {
    fontSize: 15,
    color: '#666',
    fontWeight: '500',
  },
  sloganAdjoukrou: {
    fontSize: 13,
    color: '#FF8C42',
    fontStyle: 'italic',
    marginTop: 4,
  },

  // QUESTION
  question: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 25,
  },

  // ROLES
  rolesContainer: {
    gap: 15,
    marginBottom: 30,
  },
  roleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 18,
    padding: 18,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  roleIconContainer: {
    width: 65,
    height: 65,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  roleIcon: {
    fontSize: 34,
  },
  roleContent: {
    flex: 1,
  },
  roleTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  roleDescription: {
    fontSize: 13,
    color: '#666',
    lineHeight: 17,
  },
  roleArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  roleArrowText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },

  // FOOTER
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
    marginTop: 'auto',
  },
});