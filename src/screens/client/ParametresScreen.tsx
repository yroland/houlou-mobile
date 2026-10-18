import React, { useState } from 'react';
import { lightHaptic } from '../../utils/haptics';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Alert, Switch 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useToast } from '../../components/Toast';

export default function ParametresScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState(true);

  const handleChangePassword = () => {
    Alert.alert(
      '🔒 Changer le mot de passe',
      'Un email de réinitialisation vous sera envoyé.',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Envoyer', 
          onPress: () => showToast('📧 Email envoyé !', 'success')
        }
      ]
    );
  };

  const handleSupprimerCompte = () => {
    Alert.alert(
      '⚠️ Supprimer le compte',
      'Cette action est irréversible. Voulez-vous vraiment supprimer votre compte ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { 
          text: 'Supprimer', 
          style: 'destructive',
          onPress: () => showToast('Fonctionnalité à venir', 'info')
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Paramètres</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ====== NOTIFICATIONS ====== */}
        <Text style={styles.sectionTitle}>🔔 Notifications</Text>
        <View style={styles.section}>
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Notifications push</Text>
              <Text style={styles.optionDesc}>Recevoir des alertes</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={(v) => {
                setNotifications(v);
                showToast(
                  v ? '🔔 Notifications activées' : '🔕 Notifications désactivées',
                  v ? 'success' : 'info'
                );
              }}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={notifications ? '#2E7D32' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* ====== SÉCURITÉ ====== */}
        <Text style={styles.sectionTitle}>🔒 Sécurité</Text>
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.optionRow}
            onPress={handleChangePassword}
          >
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Changer le mot de passe</Text>
              <Text style={styles.optionDesc}>Modifier votre mot de passe</Text>
            </View>
            <Text style={styles.optionArrow}>→</Text>
          </TouchableOpacity>
        </View>

        {/* ====== À PROPOS ====== */}
        <Text style={styles.sectionTitle}>ℹ️ À propos</Text>
        <View style={styles.section}>
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Version de l'appli</Text>
              <Text style={styles.optionDesc}>HOULOU</Text>
            </View>
            <Text style={styles.optionValueText}>1.0.0</Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity 
  style={styles.optionRow}
  onPress={() => {
    lightHaptic();
    Alert.alert(
      '📄 Mentions légales',
      'HOULOU est une application de courses à domicile.\n\n' +
      '• Éditeur : HOULOU SARL\n' +
      '• Siège : Abidjan, Côte d\'Ivoire\n' +
      '• Directeur de publication : Yao Koffi\n' +
      '• Contact : contact@houlou.ci\n' +
      '• Hébergement : Supabase (EU)\n\n' +
      'Conditions générales d\'utilisation :\n' +
      'L\'utilisation de HOULOU implique l\'acceptation des CGU. ' +
      'Les informations personnelles sont traitées conformément à la loi ivoirienne. ' +
      'Les produits affichés sont soumis à disponibilité.\n\n' +
      'Version 1.0.0 - Septembre 2026',
      [{ text: 'OK' }]
    );
  }}
>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Mentions légales</Text>
              <Text style={styles.optionDesc}>Conditions d'utilisation</Text>
            </View>
            <Text style={styles.optionArrow}>→</Text>
          </TouchableOpacity>
        </View>

        {/* ====== ZONE DANGEREUSE ====== */}
        <Text style={styles.sectionTitle}>⚠️ Zone dangereuse</Text>
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.optionRow}
            onPress={handleSupprimerCompte}
          >
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, styles.dangerText]}>
                Supprimer mon compte
              </Text>
              <Text style={styles.optionDesc}>Action irréversible</Text>
            </View>
            <Text style={[styles.optionArrow, styles.dangerText]}>→</Text>
          </TouchableOpacity>
        </View>

        {/* ====== INFO BAS ====== */}
        <View style={styles.footerNote}>
          <Text style={styles.footerNoteText}>
            💡 D'autres fonctionnalités arrivent bientôt : mode sombre, multi-langues, statistiques...
          </Text>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },

  // ====== HEADER ======
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  titre: { fontSize: 20, fontWeight: 'bold', color: 'white', flex: 1, textAlign: 'center' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  // ====== SECTION TITLE ======
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    marginTop: 10,
    marginLeft: 5,
  },

  // ====== SECTION ======
  section: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },

  // ====== OPTION ROW ======
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  optionInfo: { flex: 1, marginRight: 10 },
  optionTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  optionDesc: { fontSize: 12, color: '#999', marginTop: 2 },
  optionValueText: { fontSize: 14, color: '#666' },
  optionArrow: { fontSize: 18, color: '#999' },

  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 5 },

  dangerText: { color: '#C62828' },

  // ====== FOOTER NOTE ======
  footerNote: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 15,
    borderLeftWidth: 3,
    borderLeftColor: '#FF8C42',
  },
  footerNoteText: {
    fontSize: 12,
    color: '#E65100',
    lineHeight: 18,
    textAlign: 'center',
    fontStyle: 'italic',
  },
});