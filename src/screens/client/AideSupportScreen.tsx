import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, Linking, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useToast } from '../../components/Toast';
import {
  CHATBOT_ENTRIES,
  ChatbotEntry,
  findEntryById,
  findAnswerByKeywords,
  WELCOME_MESSAGE,
  FALLBACK_MESSAGE,
  AGENT_MESSAGE,
} from '../../utils/chatbotKnowledge';

// ============ TYPES MESSAGES ============
type Message = {
  id: string;
  type: 'bot' | 'user';
  text: string;
  timestamp: Date;
  suggestions?: ChatbotEntry[];    // Suggestions cliquables
  showContactButtons?: boolean;    // Boutons contact (WhatsApp/Appel/Email)
};

export default function AideSupportScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  // ============ INITIALISATION ============
  useEffect(() => {
    // Message de bienvenue + suggestions initiales
    const welcomeMsg: Message = {
      id: 'welcome',
      type: 'bot',
      text: WELCOME_MESSAGE,
      timestamp: new Date(),
      suggestions: CHATBOT_ENTRIES.slice(0, 6), // 6 premières questions
    };
    setMessages([welcomeMsg]);
  }, []);

  // ============ SCROLL EN BAS ============
  const scrollToBottom = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  // ============ AJOUTER UN MESSAGE ============
  const addMessage = (msg: Message) => {
    setMessages((prev) => [...prev, msg]);
    scrollToBottom();
  };

  // ============ ENVOYER MESSAGE UTILISATEUR ============
  const handleSend = (text?: string) => {
    const messageText = text || inputText.trim();
    if (!messageText) return;

    // 1. Ajouter le message utilisateur
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      text: messageText,
      timestamp: new Date(),
    };
    addMessage(userMsg);
    setInputText('');

    // 2. Faire "réfléchir" le bot
    setIsTyping(true);
    setTimeout(() => {
      const botResponse = generateBotResponse(messageText);
      addMessage(botResponse);
      setIsTyping(false);
    }, 800); // Délai réaliste
  };

  // ============ GÉNÉRER RÉPONSE BOT ============
  const generateBotResponse = (userText: string): Message => {
    // Cherche par mots-clés
    const found = findAnswerByKeywords(userText);

    if (found) {
      // Si c'est "Parler à un agent", afficher les boutons de contact
      if (found.id === 'contact_agent') {
        return {
          id: `bot-${Date.now()}`,
          type: 'bot',
          text: found.answer,
          timestamp: new Date(),
          showContactButtons: true,
        };
      }

      // Réponse normale + suggestions
      const suggestions = found.suggestions
        ?.map((id) => findEntryById(id))
        .filter((e): e is ChatbotEntry => e !== null) || [];

      return {
        id: `bot-${Date.now()}`,
        type: 'bot',
        text: found.answer,
        timestamp: new Date(),
        suggestions: suggestions.length > 0 ? suggestions : undefined,
      };
    }

    // Pas de match → fallback
    return {
      id: `bot-${Date.now()}`,
      type: 'bot',
      text: FALLBACK_MESSAGE,
      timestamp: new Date(),
      suggestions: CHATBOT_ENTRIES.slice(0, 6),
    };
  };

  // ============ CLIC SUR SUGGESTION ============
  const handleSuggestionClick = (entry: ChatbotEntry) => {
    // Ajouter comme message utilisateur
    const userMsg: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      text: entry.question,
      timestamp: new Date(),
    };
    addMessage(userMsg);

    // Réponse bot
    setIsTyping(true);
    setTimeout(() => {
      const botResponse = generateBotResponse(entry.question);
      addMessage(botResponse);
      setIsTyping(false);
    }, 800);
  };

  // ============ CONTACT AGENT ============
  const handleContact = (mode: 'whatsapp' | 'call' | 'email') => {
    const phone = '+2250700000000';
    const email = 'support@houlou.com';

    switch (mode) {
      case 'whatsapp':
        Linking.openURL(`https://wa.me/${phone.replace(/\+/g, '')}?text=Bonjour%20HOULOU`);
        break;
      case 'call':
        Linking.openURL(`tel:${phone}`);
        break;
      case 'email':
        Linking.openURL(`mailto:${email}?subject=Aide%20HOULOU`);
        break;
    }
    showToast('Redirection vers l\'agent...', 'info');
  };

  // ============ RESET CHAT ============
  const handleReset = () => {
    setMessages([{
      id: 'welcome-reset',
      type: 'bot',
      text: WELCOME_MESSAGE,
      timestamp: new Date(),
      suggestions: CHATBOT_ENTRIES.slice(0, 6),
    }]);
    showToast('Chat réinitialisé', 'info');
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* ====== HEADER ====== */}
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>

        <View style={styles.headerCenter}>
          <View style={styles.botAvatar}>
            <Text style={styles.botAvatarText}>🤖</Text>
          </View>
          <View>
            <Text style={styles.titre}>HOULOU Bot</Text>
            <View style={styles.statusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>En ligne</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity onPress={handleReset}>
          <Text style={styles.resetIcon}>↻</Text>
        </TouchableOpacity>
      </View>

      {/* ====== CHAT ====== */}
      <KeyboardAvoidingView
  style={styles.flex1}
  behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
  keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
>
        <ScrollView
  ref={scrollRef}
  style={styles.scrollView}
  contentContainerStyle={styles.scrollContent}
  showsVerticalScrollIndicator={false}
  keyboardShouldPersistTaps="handled"
>
          {messages.map((msg) => (
            <View key={msg.id}>
              {/* Bulle */}
              <View
                style={[
                  styles.messageRow,
                  msg.type === 'user' ? styles.messageRowUser : styles.messageRowBot,
                ]}
              >
                {msg.type === 'bot' && (
                  <View style={styles.msgAvatar}>
                    <Text style={styles.msgAvatarText}>🤖</Text>
                  </View>
                )}
                <View
                  style={[
                    styles.messageBubble,
                    msg.type === 'user' ? styles.bubbleUser : styles.bubbleBot,
                  ]}
                >
                  <Text
                    style={[
                      styles.messageText,
                      msg.type === 'user' && styles.messageTextUser,
                    ]}
                  >
                    {msg.text}
                  </Text>
                </View>
              </View>

              {/* Suggestions cliquables */}
              {msg.suggestions && msg.suggestions.length > 0 && (
                <View style={styles.suggestionsContainer}>
                  {msg.suggestions.map((sugg) => (
                    <TouchableOpacity
                      key={sugg.id}
                      style={styles.suggestionBtn}
                      onPress={() => handleSuggestionClick(sugg)}
                    >
                      <Text style={styles.suggestionText}>{sugg.question}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* Boutons contact (agent) */}
              {msg.showContactButtons && (
                <View style={styles.contactContainer}>
                  <TouchableOpacity
                    style={[styles.contactBtn, styles.contactWhatsapp]}
                    onPress={() => handleContact('whatsapp')}
                  >
                    <Text style={styles.contactBtnText}>💬 WhatsApp</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.contactBtn, styles.contactCall]}
                    onPress={() => handleContact('call')}
                  >
                    <Text style={styles.contactBtnText}>📞 Appeler</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.contactBtn, styles.contactEmail]}
                    onPress={() => handleContact('email')}
                  >
                    <Text style={styles.contactBtnText}>📧 Email</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}

          {/* Indicateur "en train d'écrire" */}
          {isTyping && (
            <View style={styles.messageRowBot}>
              <View style={styles.msgAvatar}>
                <Text style={styles.msgAvatarText}>🤖</Text>
              </View>
              <View style={[styles.messageBubble, styles.bubbleBot]}>
                <ActivityIndicator size="small" color="#2E7D32" />
              </View>
            </View>
          )}
        </ScrollView>

        {/* ====== INPUT ====== */}
        <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <TextInput
            style={styles.input}
            placeholder="Écrivez votre message..."
            placeholderTextColor="#999"
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={300}
            onSubmitEditing={() => handleSend()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            onPress={() => handleSend()}
            disabled={!inputText.trim()}
          >
            <Text style={styles.sendBtnText}>➤</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9F6F0' },
  flex1: { flex: 1 },

  // ====== HEADER ======
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingBottom: 12,
    backgroundColor: '#2E7D32',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  backButton: { fontSize: 28, color: 'white', fontWeight: '500', width: 40 },
  headerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  botAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'white',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 10,
  },
  botAvatarText: { fontSize: 22 },
  titre: { fontSize: 16, fontWeight: 'bold', color: 'white' },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  statusDot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: '#4CAF50', marginRight: 5,
  },
  statusText: { fontSize: 11, color: 'rgba(255,255,255,0.85)' },
  resetIcon: { fontSize: 22, color: 'white', fontWeight: 'bold', width: 40, textAlign: 'right' },

  // ====== SCROLL ======
  scrollView: { flex: 1 },
  scrollContent: { padding: 15, paddingBottom: 20 },

  // ====== MESSAGE ROWS ======
  messageRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-end' },
  messageRowUser: { justifyContent: 'flex-end' },
  messageRowBot: { justifyContent: 'flex-start' },
  msgAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: '#E8F5E9',
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },
  msgAvatarText: { fontSize: 18 },

  // ====== BULLES ======
  messageBubble: {
    maxWidth: '78%',
    padding: 12,
    borderRadius: 18,
  },
  bubbleBot: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleUser: {
    backgroundColor: '#2E7D32',
    borderBottomRightRadius: 4,
  },
  messageText: { fontSize: 14, color: '#333', lineHeight: 20 },
  messageTextUser: { color: 'white' },

  // ====== SUGGESTIONS ======
  suggestionsContainer: {
    marginLeft: 40,
    marginBottom: 10,
    gap: 6,
  },
  suggestionBtn: {
    backgroundColor: '#FFF3E0',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FF8C42',
    alignSelf: 'flex-start',
    maxWidth: '90%',
  },
  suggestionText: { fontSize: 13, color: '#E65100', fontWeight: '500' },

  // ====== CONTACT BUTTONS ======
  contactContainer: {
    marginLeft: 40,
    marginBottom: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  contactBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    minWidth: 100,
    alignItems: 'center',
  },
  contactWhatsapp: { backgroundColor: '#25D366' },
  contactCall: { backgroundColor: '#FF8C42' },
  contactEmail: { backgroundColor: '#2196F3' },
  contactBtnText: { color: 'white', fontSize: 13, fontWeight: 'bold' },

  // ====== INPUT ======
 inputContainer: {
  flexDirection: 'row',
  alignItems: 'flex-end',
  paddingHorizontal: 12,
  paddingTop: 10,
  backgroundColor: 'white',
  borderTopWidth: 1,
  borderTopColor: '#F0F0F0',
  gap: 8,
  minHeight: 60,
},
  input: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    color: '#333',
    maxHeight: 100,
    minHeight: 44,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: '#2E7D32',
    justifyContent: 'center', alignItems: 'center',
    marginBottom: 2,
  },
  sendBtnDisabled: { backgroundColor: '#CCC' },
  sendBtnText: { color: 'white', fontSize: 20, fontWeight: 'bold' },
});