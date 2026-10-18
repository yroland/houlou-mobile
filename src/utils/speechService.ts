// src/utils/speechService.ts
import * as Speech from 'expo-speech';

export const lireListeCourses = (articles: string[]) => {
  const texte = articles.join('. ');
  Speech.speak(texte, {
    language: 'fr-FR',
    rate: 0.9,  // Vitesse normale
  });
};

export const stopLecture = () => {
  Speech.stop();
};