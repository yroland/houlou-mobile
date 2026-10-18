import React from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView 
} from 'react-native';

// Import Leaflet et React Leaflet (uniquement sur le web)
import 'leaflet/dist/leaflet.css';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';

export default function ConfirmationCommandeScreen({ navigation, route }: any) {
  const commande = route?.params?.commande;

  // Coordonnées par défaut (Abidjan, Côte d'Ivoire)
  const defaultPosition: [number, number] = [5.3599, -4.0083];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.successCard}>
        <Text style={styles.successIcon}>✅</Text>
        <Text style={styles.successTitle}>Commande confirmée !</Text>
        <Text style={styles.successText}>
          Ta commande a bien été enregistrée. Un livreur va bientôt la prendre en charge.
        </Text>

        {commande && (
          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>N° de commande</Text>
            <Text style={styles.infoValue}>#{commande.id}</Text>
          </View>
        )}

        {/* Carte Leaflet pour le web */}
        <View style={styles.mapContainer}>
          <MapContainer 
            center={defaultPosition} 
            zoom={13} 
            style={{ height: '300px', width: '100%', borderRadius: 15 }}
          >
            <TileLayer
              attribution='© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={defaultPosition}>
              <Popup>
                Position de livraison <br /> HOULOU
              </Popup>
            </Marker>
          </MapContainer>
        </View>

        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Home')}
        >
          <Text style={styles.buttonText}>Retour à l'accueil</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={() => navigation.navigate('Commandes')}
        >
          <Text style={styles.secondaryButtonText}>Voir mes commandes</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#F9F6F0' 
  },
  content: {
    padding: 20,
    paddingBottom: 50,
  },
  successCard: {
    padding: 25,
    backgroundColor: 'white',
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
    elevation: 3,
  },
  successIcon: { 
    fontSize: 60, 
    marginBottom: 15 
  },
  successTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2E7D32',
    marginBottom: 10,
    textAlign: 'center',
  },
  successText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  infoBox: {
    width: '100%',
    backgroundColor: '#E8F5E9',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    alignItems: 'center',
  },
  infoLabel: { 
    fontSize: 12, 
    color: '#666' 
  },
  infoValue: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#2E7D32' 
  },
  mapContainer: {
    width: '100%',
    height: 300,
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  button: {
    width: '100%',
    backgroundColor: '#FF8C42',
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: { 
    color: 'white', 
    fontSize: 16, 
    fontWeight: 'bold' 
  },
  secondaryButton: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#FF8C42',
  },
  secondaryButtonText: {
    color: '#FF8C42',
    fontSize: 16,
    fontWeight: 'bold',
  },
});