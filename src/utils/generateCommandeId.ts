/**
 * Génère une référence de commande unique au format :
 * Ykr_JJMMAA_NNNNNN_HL
 * 
 * Ex: Ykr_200926_000001_HL
 *  - Ykr : Initiales du client (Yao Koffi Roland)
 *  - 200926 : Date (JJ MM AA)
 *  - 000001 : N° séquentiel du jour (6 chiffres)
 *  - HL : HOULOU
 */

// Récupère les initiales d'un nom (max 3 lettres)
export const getInitiales = (nom: string): string => {
  if (!nom || !nom.trim()) return 'Cli';

  const mots = nom.trim().split(/\s+/).filter(Boolean);
  
  // Prendre la première lettre de chaque mot (max 3 mots)
  const initiales = mots
    .slice(0, 3)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join('');

  // Si une seule lettre, ajouter les 2 suivantes du nom
  if (initiales.length === 1) {
    const prenom = mots[0];
    return prenom.charAt(0).toUpperCase() + 
           prenom.charAt(1).toLowerCase() + 
           prenom.charAt(2).toLowerCase();
  }

  // Sinon, mettre la 1ère en majuscule + le reste en minuscule
  // YKR → Ykr
  return initiales.charAt(0).toUpperCase() + 
         initiales.slice(1).toLowerCase();
};

// Formate la date en JJMMAA (ex: 20/09/2026 → 200926)
export const formatDateShort = (date: Date = new Date()): string => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);
  return `${day}${month}${year}`;
};

// Formate le numéro séquentiel en 6 chiffres (1 → 000001)
export const formatSequence = (num: number): string => {
  return String(num).padStart(6, '0');
};

// Génère la référence complète
export const generateCommandeReference = (
  nomClient: string,
  sequence: number,
  date: Date = new Date()
): string => {
  const initiales = getInitiales(nomClient);
  const dateStr = formatDateShort(date);
  const seqStr = formatSequence(sequence);
  return `${initiales}_${dateStr}_${seqStr}_HL`;
};

// Génère juste le préfixe date pour la requête Supabase
export const getDatePrefix = (date: Date = new Date()): string => {
  const dateStr = formatDateShort(date);
  return `_${dateStr}_`;
};