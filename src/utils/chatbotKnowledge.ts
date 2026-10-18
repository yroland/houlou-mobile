/**
 * Base de connaissances du chatbot HOULOU
 */

export type ChatbotEntry = {
  id: string;
  keywords: string[];
  question: string;
  answer: string;
  suggestions?: string[];
  priority?: number;       // ✅ Priorité (plus élevé = gagne en cas d'égalité)
};

export const CHATBOT_ENTRIES: ChatbotEntry[] = [
  // ============ COMMENT COMMANDER (priorité haute) ============
  {
    id: 'comment_commander',
    priority: 10,   // ✅ Priorité HAUTE
    keywords: [
      'comment commander', 'comment passer', 'passer commande', 'passer une commande',
      'comment acheter', 'faire une commande', 'faire commande', 'commander',
      'achat', 'acheter', 'commande nouvelle',
    ],
    question: '🛒 Comment passer une commande',
    answer: 'Pour passer une commande :\n\n1️⃣ Ajoutez des produits au panier 🛒\n2️⃣ Allez dans le panier\n3️⃣ Cliquez sur "Passer la commande"\n4️⃣ Remplissez l\'adresse et le téléphone\n5️⃣ Choisissez le paiement\n6️⃣ Confirmez la commande ✅\n\nVous recevrez votre commande en 30 min à 1h !',
    suggestions: ['suivi_commande', 'paiement', 'frais_livraison'],
  },

  // ============ SUIVRE COMMANDE ============
  {
    id: 'suivi_commande',
    priority: 5,
    keywords: [
      'suivre', 'suivi', 'où est', 'où est ma', 'tracking', 'statut commande',
      'état commande', 'localisation commande', 'où est ma commande',
      'ma commande arrive', 'livreur arrive',
    ],
    question: '📦 Suivre ma commande',
    answer: 'Pour suivre votre commande :\n\n1️⃣ Allez dans "Mes commandes" 📦 (barre du bas)\n2️⃣ Cliquez sur la commande concernée\n3️⃣ Cliquez sur "🛵 Suivre en temps réel"\n\nVous verrez la progression en direct + la position du livreur ! 🚴',
    suggestions: ['delai_livraison', 'contact_livreur'],
  },

  // ============ DÉLAIS ============
  {
    id: 'delai_livraison',
    priority: 3,
    keywords: [
      'délai', 'délais', 'combien de temps', 'durée', 'minutes', 'heures',
      'temps livraison', 'quand', 'rapidement', 'combien de minutes',
    ],
    question: '🚚 Délais de livraison',
    answer: 'Nos délais de livraison :\n\n⏱️ 30 min à 1h selon votre zone\n📍 Abidjan : 30-45 min en moyenne\n📍 Périphérie : 45 min - 1h\n\n💡 Astuce : Suivez la commande en temps réel pour connaître l\'ETA exact !',
    suggestions: ['suivi_commande', 'frais_livraison'],
  },

  // ============ FRAIS ============
  {
    id: 'frais_livraison',
    priority: 3,
    keywords: [
      'frais', 'frais livraison', 'prix livraison', 'coût', 'tarif', 'combien coûte',
      'coûte livraison', 'cher',
    ],
    question: '💰 Frais de livraison',
    answer: 'Nos frais de livraison :\n\n📍 Zone 1 (Cocody, Plateau...) : 1 000 - 2 000 FCFA\n📍 Zone 2 (Yopougon, Abobo...) : 1 500 - 2 500 FCFA\n\n🎁 GRATUIT dès 20 000 FCFA d\'achat !',
    suggestions: ['promo', 'paiement'],
  },

  // ============ PAIEMENT ============
  {
    id: 'paiement',
    priority: 5,
    keywords: [
      'paiement', 'payer', 'mobile money', 'orange money', 'mtn', 'momo',
      'carte', 'espèces', 'cash', 'comment payer', 'mode paiement', 'moyen paiement',
    ],
    question: '💳 Modes de paiement',
    answer: 'Nous acceptons plusieurs modes de paiement :\n\n💵 Espèces à la livraison\n📱 Orange Money\n📱 MTN Mobile Money\n💳 Cartes bancaires (Visa/Mastercard)\n\n💡 Paiement en ligne bientôt disponible !',
    suggestions: ['frais_livraison', 'annuler'],
  },

  // ============ ANNULER ============
  {
    id: 'annuler',
    priority: 5,
    keywords: [
      'annuler', 'annulation', 'cancel', 'annule', 'annulé',
      'supprimer commande', 'arrêter commande',
    ],
    question: '↩️ Annuler une commande',
    answer: 'Pour annuler une commande :\n\n⏱️ Vous pouvez annuler tant que la commande n\'est pas en cours de livraison\n\n1️⃣ Contactez-nous immédiatement\n2️⃣ WhatsApp : +225 07 00 00 00 00\n3️⃣ Ou appelez le support\n\n⚠️ Une fois en route, l\'annulation n\'est plus possible.',
    suggestions: ['contact_agent', 'remboursement'],
  },

  // ============ REMBOURSEMENT ============
  {
    id: 'remboursement',
    priority: 3,
    keywords: [
      'rembourser', 'remboursement', 'remboursé', 'argent retour',
      'retour produit', 'produit non conforme',
    ],
    question: '💸 Remboursement',
    answer: 'Remboursement en cas de problème :\n\n✅ Produit non conforme → Remboursement intégral\n✅ Produit manquant → Remboursement du produit\n✅ Retard important → Bon de réduction\n\n📞 Contactez le support dans les 24h pour ouvrir un dossier.',
    suggestions: ['contact_agent'],
  },

  // ============ LIVREUR ============
  {
    id: 'contact_livreur',
    priority: 5,
    keywords: [
      'livreur', 'contacter livreur', 'appeler livreur', 'numéro livreur',
      'parler livreur', 'joindre livreur',
    ],
    question: '📞 Contacter le livreur',
    answer: 'Pour contacter votre livreur :\n\n1️⃣ Allez dans "Mes commandes"\n2️⃣ Cliquez sur la commande\n3️⃣ Cliquez sur "📞 Contacter le livreur"\n\n⚠️ Le bouton s\'active UNIQUEMENT lorsque le livreur a été assigné à votre commande.',
    suggestions: ['suivi_commande', 'delai_livraison'],
  },

  // ============ MODIFIER ============
  {
    id: 'modifier_commande',
    priority: 4,
    keywords: [
      'modifier', 'changer commande', 'ajouter produit', 'modifier produit',
      'changer adresse', 'modifier adresse',
    ],
    question: '✏️ Modifier ma commande',
    answer: 'Malheureusement, une commande validée ne peut plus être modifiée.\n\n💡 Solution :\n1️⃣ Annulez la commande (si pas encore en livraison)\n2️⃣ Repassez une nouvelle commande avec les bons articles\n\n📞 Ou contactez le support pour vous aider.',
    suggestions: ['annuler', 'contact_agent'],
  },

  // ============ PROMO ============
  {
    id: 'promo',
    priority: 3,
    keywords: [
      'promo', 'promotion', 'réduction', 'code promo', 'offre', 'gratuit',
      'gratuite', 'remise',
    ],
    question: '🎁 Promotions en cours',
    answer: 'Promotions HOULOU :\n\n🎉 1ère commande → Livraison offerte !\n🎁 Livraison gratuite dès 20 000 FCFA\n⭐ Programme fidélité bientôt disponible\n\n💡 Activez les notifications pour ne rien rater !',
    suggestions: ['notifications', 'frais_livraison'],
  },

  // ============ NOTIFICATIONS ============
  {
    id: 'notifications',
    priority: 3,
    keywords: [
      'notification', 'notifications', 'alerte', 'prévenir', 'informé',
      'activer notification', 'désactiver notification',
    ],
    question: '🔔 Notifications',
    answer: 'Gérez vos notifications :\n\n1️⃣ Drawer → Notifications\n2️⃣ Ou Compte → Notifications\n\nVous pouvez activer/désactiver :\n📦 Commandes\n🛵 Livraisons\n🎁 Promotions\n📧 Emails',
    suggestions: ['promo'],
  },

  // ============ COMPTE ============
  {
    id: 'compte',
    priority: 3,
    keywords: [
      'compte', 'profil', 'inscription', 'modifier profil', 'photo', 'nom',
      'changer nom', 'changer photo', 'changer email',
    ],
    question: '👤 Mon compte',
    answer: 'Gérer votre compte :\n\n1️⃣ Allez dans "Compte" 👤\n2️⃣ Cliquez sur "Modifier le profil"\n\nVous pouvez changer :\n📸 Photo\n📝 Nom\n📧 Email\n📞 Téléphone',
    suggestions: ['adresses', 'securite'],
  },

  // ============ ADRESSES ============
  {
    id: 'adresses',
    priority: 3,
    keywords: [
      'adresse', 'adresses', 'livraison domicile', 'bureau', 'position',
      'changer adresse', 'ajouter adresse',
    ],
    question: '📍 Mes adresses',
    answer: 'Gérer vos adresses :\n\n1️⃣ Drawer → Mes adresses\n2️⃣ Ajoutez plusieurs adresses (Maison, Bureau...)\n3️⃣ Définissez une adresse par défaut\n\n💡 Vous pouvez utiliser votre position GPS actuelle !',
    suggestions: ['compte'],
  },

  // ============ SÉCURITÉ ============
  {
    id: 'securite',
    priority: 3,
    keywords: [
      'sécurité', 'mot de passe', 'password', 'sécuriser', 'piraté',
      'changer mot de passe',
    ],
    question: '🔒 Sécurité',
    answer: 'Sécurité du compte :\n\n🔐 Changez votre mot de passe régulièrement\n📍 Drawer → Paramètres → Sécurité\n\n🛡️ Ne partagez jamais vos identifiants\n📱 Vos paiements sont 100% sécurisés',
    suggestions: ['compte', 'contact_agent'],
  },

  // ============ CONTACT AGENT ============
  {
    id: 'contact_agent',
    priority: 1,   // Priorité basse (en dernier recours)
    keywords: [
      'agent', 'humain', 'personne réelle', 'parler à quelqu\'un',
      'contact', 'support', 'problème', 'réclamation', 'plainte',
      'parler agent',
    ],
    question: '👤 Parler à un agent',
    answer: 'Je vous mets en relation avec un agent HOULOU :\n\n📱 WhatsApp : +225 07 00 00 00 00\n📞 Appel : +225 07 00 00 00 00\n📧 Email : support@houlou.com\n\n⏰ Disponible 7j/7 de 7h à 22h',
    suggestions: [],
  },
];

// ============ MATCHING CORRIGÉ ============
export const findAnswerByKeywords = (text: string): ChatbotEntry | null => {
  const normalized = text
    .toLowerCase()
    .trim()
    .replace(/[?!.,;:'"]/g, '');  // Nettoyer la ponctuation

  if (!normalized || normalized.length < 2) return null;

  // ÉTAPE 1 : Calculer le score KEYWORD UNIQUEMENT
  const scored = CHATBOT_ENTRIES.map((entry) => {
    let keywordScore = 0;
    let matchedKeywords: string[] = [];

    for (const keyword of entry.keywords) {
      const kw = keyword.toLowerCase();
      // Match : le keyword est CONTENU dans le texte
      if (normalized.includes(kw)) {
        // Score = longueur du keyword (les longs sont plus spécifiques)
        keywordScore += kw.length;
        matchedKeywords.push(kw);
      }
    }

    return {
      entry,
      keywordScore,
      matchedKeywords,
      priority: entry.priority || 0,
    };
  });

  // ÉTAPE 2 : Filtrer ceux qui ont au moins 1 keyword matché
  const matches = scored.filter((s) => s.keywordScore > 0);

  if (matches.length === 0) {
    console.log('🤖 Aucun keyword matché');
    return null;
  }

  // ÉTAPE 3 : Trier par score keyword, PUIS par priorité en cas d'égalité
  matches.sort((a, b) => {
    // D'abord : score keyword
    if (b.keywordScore !== a.keywordScore) {
      return b.keywordScore - a.keywordScore;
    }
    // En cas d'égalité : priorité
    return b.priority - a.priority;
  });

  const winner = matches[0];
  console.log('🤖 Bot match:', {
    texte: normalized,
    gagnant: winner.entry.id,
    score: winner.keywordScore,
    keywords: winner.matchedKeywords,
    top3: matches.slice(0, 3).map((m) => ({
      id: m.entry.id,
      score: m.keywordScore,
      priority: m.priority,
    })),
  });

  return winner.entry;
};

export const findEntryById = (id: string): ChatbotEntry | null => {
  return CHATBOT_ENTRIES.find((entry) => entry.id === id) || null;
};

export const WELCOME_MESSAGE = `Bonjour ! 👋

Je suis HOULOU Bot 🤖, votre assistant virtuel.

Choisissez une question ci-dessous ou écrivez votre problème. Je ferai de mon mieux pour vous aider ! 💪`;

export const FALLBACK_MESSAGE = `Désolé, je n'ai pas bien compris votre demande. 😅

Reformulez ou choisissez un sujet ci-dessous :`;

export const AGENT_MESSAGE = `Je vous transfère à un agent humain 👤`;