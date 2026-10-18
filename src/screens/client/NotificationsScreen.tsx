import React, { useState, useEffect } from 'react';
import { 
  View, Text, StyleSheet, ScrollView, TouchableOpacity, 
  Switch, ActivityIndicator 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useToast } from '../../components/Toast';

const STORAGE_KEY = '@houlou_notifications';

type Prefs = {
  pushEnabled: boolean;
  ordersNotif: boolean;
  deliveryNotif: boolean;
  promosNotif: boolean;
  emailNotif: boolean;
};

const DEFAULT_PREFS: Prefs = {
  pushEnabled: true,
  ordersNotif: true,
  deliveryNotif: true,
  promosNotif: true,
  emailNotif: false,
};

export default function NotificationsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ============ CHARGEMENT AU DÉMARRAGE ============
  useEffect(() => {
    loadPrefs();
  }, []);

  const loadPrefs = async () => {
    try {
      console.log('🔔 Chargement des préférences notifications...');
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // Fusionner avec les défauts (au cas où de nouvelles clés seraient ajoutées)
        setPrefs({ ...DEFAULT_PREFS, ...parsed });
        console.log('✅ Préférences chargées:', parsed);
      } else {
        console.log('ℹ️ Aucune préférence enregistrée, valeurs par défaut');
      }
    } catch (error) {
      console.error('❌ Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  // ============ SAUVEGARDE AUTO ============
  const savePrefs = async (newPrefs: Prefs) => {
    try {
      setSaving(true);
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newPrefs));
      console.log('✅ Préférences sauvegardées:', newPrefs);
    } catch (error) {
      console.error('❌ Erreur sauvegarde:', error);
      showToast('Impossible de sauvegarder', 'error');
    } finally {
      setSaving(false);
    }
  };

  // ============ UPDATE UNE PREF ============
  const updatePref = (key: keyof Prefs, value: boolean, message: string) => {
    const newPrefs = { ...prefs, [key]: value };
    setPrefs(newPrefs);
    savePrefs(newPrefs);  // ✅ Sauvegarde auto
    showToast(message, value ? 'success' : 'info');
  };

  // ============ TOGGLE PRINCIPAL PUSH ============
  const handlePushToggle = (value: boolean) => {
    const newPrefs = {
      ...prefs,
      pushEnabled: value,
      // Si on désactive push, on désactive les sous-options visuellement mais on ne les perd pas
    };
    setPrefs(newPrefs);
    savePrefs(newPrefs);
    showToast(
      value ? '🔔 Notifications push activées' : '🔕 Notifications push désactivées',
      value ? 'success' : 'info'
    );
  };

  // ============ RESET TOUTES LES PREFS ============
  const handleReset = () => {
    setPrefs(DEFAULT_PREFS);
    savePrefs(DEFAULT_PREFS);
    showToast('Préférences réinitialisées', 'info');
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backButton}>←</Text>
          </TouchableOpacity>
          <Text style={styles.titre}>Notifications</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Text style={styles.loadingText}>Chargement...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <Text style={styles.titre}>Notifications</Text>
        <TouchableOpacity onPress={handleReset}>
          <Text style={styles.resetIcon}>↻</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* ====== INFO BANNIÈRE ====== */}
        <View style={styles.infoBanner}>
          <Text style={styles.infoBannerText}>
            💡 Vos préférences sont sauvegardées automatiquement
          </Text>
        </View>

        {/* ====== SECTION PUSH ====== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🔔 Notifications Push</Text>
          </View>

          <View style={styles.mainOptionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Activer les notifications</Text>
              <Text style={styles.optionDesc}>
                Recevoir des alertes sur votre téléphone
              </Text>
            </View>
            <Switch
              value={prefs.pushEnabled}
              onValueChange={handlePushToggle}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={prefs.pushEnabled ? '#2E7D32' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* ====== SECTION TYPES ====== */}
        <View style={[styles.section, !prefs.pushEnabled && styles.sectionDisabled]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, !prefs.pushEnabled && styles.textDisabled]}>
              📱 Types de notifications
            </Text>
            {!prefs.pushEnabled && (
              <Text style={styles.sectionHint}>
                Activez les push pour modifier
              </Text>
            )}
          </View>

          {/* Commandes */}
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, !prefs.pushEnabled && styles.textDisabled]}>
                📦 Commandes
              </Text>
              <Text style={[styles.optionDesc, !prefs.pushEnabled && styles.textDisabled]}>
                Statut de vos commandes
              </Text>
            </View>
            <Switch
              value={prefs.ordersNotif}
              onValueChange={(v) => updatePref('ordersNotif', v, v ? '📦 Alertes commandes activées' : '📦 Alertes commandes désactivées')}
              disabled={!prefs.pushEnabled}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={prefs.ordersNotif && prefs.pushEnabled ? '#2E7D32' : '#f4f3f4'}
            />
          </View>

          <View style={styles.divider} />

          {/* Livraisons */}
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, !prefs.pushEnabled && styles.textDisabled]}>
                🛵 Livraisons
              </Text>
              <Text style={[styles.optionDesc, !prefs.pushEnabled && styles.textDisabled]}>
                Suivi en temps réel
              </Text>
            </View>
            <Switch
              value={prefs.deliveryNotif}
              onValueChange={(v) => updatePref('deliveryNotif', v, v ? '🛵 Alertes livraisons activées' : '🛵 Alertes livraisons désactivées')}
              disabled={!prefs.pushEnabled}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={prefs.deliveryNotif && prefs.pushEnabled ? '#2E7D32' : '#f4f3f4'}
            />
          </View>

          <View style={styles.divider} />

          {/* Promotions */}
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={[styles.optionTitle, !prefs.pushEnabled && styles.textDisabled]}>
                🎁 Promotions
              </Text>
              <Text style={[styles.optionDesc, !prefs.pushEnabled && styles.textDisabled]}>
                Offres spéciales et réductions
              </Text>
            </View>
            <Switch
              value={prefs.promosNotif}
              onValueChange={(v) => updatePref('promosNotif', v, v ? '🎁 Alertes promos activées' : '🎁 Alertes promos désactivées')}
              disabled={!prefs.pushEnabled}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={prefs.promosNotif && prefs.pushEnabled ? '#2E7D32' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* ====== SECTION EMAIL ====== */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>📧 Notifications Email</Text>
          </View>
          <View style={styles.optionRow}>
            <View style={styles.optionInfo}>
              <Text style={styles.optionTitle}>Recevoir par email</Text>
              <Text style={styles.optionDesc}>
                Confirmation et récapitulatif de commande
              </Text>
            </View>
            <Switch
              value={prefs.emailNotif}
              onValueChange={(v) => updatePref('emailNotif', v, v ? '📧 Emails activés' : '📧 Emails désactivés')}
              trackColor={{ false: '#E0E0E0', true: '#A5D6A7' }}
              thumbColor={prefs.emailNotif ? '#2E7D32' : '#f4f3f4'}
            />
          </View>
        </View>

        {/* ====== NOTE INFO ====== */}
        <View style={styles.footerNote}>
          <Text style={styles.footerNoteText}>
            ⚙️ Ces préférences s'appliquent uniquement à votre compte HOULOU.
            Vous pouvez les modifier à tout moment.
          </Text>
        </View>

        {/* ====== INDICATEUR SAUVEGARDE ====== */}
        {saving && (
          <View style={styles.savingIndicator}>
            <ActivityIndicator size="small" color="#2E7D32" />
            <Text style={styles.savingText}>Sauvegarde...</Text>
          </View>
        )}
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
  resetIcon: { fontSize: 24, color: 'white', fontWeight: 'bold' },

  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 15, fontSize: 16, color: '#666' },

  scrollView: { flex: 1 },
  scrollContent: { padding: 15 },

  // ====== INFO BANNER ======
  infoBanner: {
    backgroundColor: '#E8F5E9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 15,
    borderLeftWidth: 3,
    borderLeftColor: '#2E7D32',
  },
  infoBannerText: { fontSize: 13, color: '#2E7D32', fontWeight: '500' },

  // ====== SECTIONS ======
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
  sectionDisabled: { opacity: 0.6 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  sectionHint: {
    fontSize: 11,
    color: '#FF8C42',
    fontStyle: 'italic',
    fontWeight: '600',
  },

  // ====== MAIN OPTION (Push global) ======
  mainOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },

  // ====== OPTIONS ======
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  optionInfo: { flex: 1, marginRight: 10 },
  optionTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  optionDesc: { fontSize: 12, color: '#999', marginTop: 2 },
  textDisabled: { color: '#BBB' },

  divider: { height: 1, backgroundColor: '#F0F0F0', marginVertical: 2 },

  // ====== FOOTER NOTE ======
  footerNote: {
    backgroundColor: '#FFF3E0',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
  },
  footerNoteText: {
    fontSize: 12,
    color: '#E65100',
    lineHeight: 18,
    textAlign: 'center',
  },

  // ====== SAVING INDICATOR ======
  savingIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 10,
    gap: 8,
  },
  savingText: { fontSize: 12, color: '#2E7D32', fontStyle: 'italic' },
});