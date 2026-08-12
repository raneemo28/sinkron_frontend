import { create } from 'zustand';
import { Alert, Platform } from 'react-native';
import * as Speech from 'expo-speech';
import { Orchestrator } from '../ai/orchestrator';
import { scanText, loadSafetyTree } from '../ai/safety/ruleEngine';
import { ModelLifecycleManager } from '../ai/lifecycle/modelLifecycle';
import { SttService } from '../ai/stt/mockSttService';
import { startSession, getMessages } from '../db/repositories/conversationRepository';
import { db } from '../db/client';
import { localEntryAnalysis } from '../db/schema';
import { eq } from 'drizzle-orm';
import { useSettingsStore } from './settingsStore';
import i18n from '../i18n';

export interface ConversationMessage {
  id: string;
  role: string;
  content: string;
}

export interface ConversationStore {
  type: string;
  triggerReason?: string;
  onFinalizeSuccess?: () => void;
  text: string;
  messages: ConversationMessage[];
  loading: boolean;
  risk: boolean;
  conversationId: string | null;
  recording: boolean;
  finalizing: boolean;
  speaking: boolean;
  summary: { mood: number; tone: string; text: string } | null;
  aiEnabled: boolean;
  setText: (text: string) => void;
  setMessages: (messages: ConversationMessage[] | ((prev: ConversationMessage[]) => ConversationMessage[])) => void;
  setRisk: (risk: boolean) => void;
  setLoading: (loading: boolean) => void;
  setRecording: (recording: boolean) => void;
  setFinalizing: (finalizing: boolean) => void;
  setSummary: (summary: { mood: number; tone: string; text: string } | null) => void;
  send: (messageText?: string) => Promise<void>;
  handleVoicePress: () => Promise<void>;
  handleSkip: () => void;
  handleFinalize: () => Promise<void>;
  handleSpeak: (speakText: string) => void;
  handleStopSpeaking: () => void;
  initSession: (userId: string, type: string, triggerReason?: string, onFinalizeSuccess?: () => void) => Promise<void>;
  cleanup: () => void;
}

let orchestratorInstance: Orchestrator | null = null;
let sttInstance: SttService | null = null;
const lifecycle = ModelLifecycleManager.getInstance();

export const useConversationStore = create<ConversationStore>((set, get) => ({
  type: 'reflective_journal',
  triggerReason: undefined,
  onFinalizeSuccess: undefined,
  text: '',
  messages: [],
  loading: false,
  risk: false,
  conversationId: null,
  recording: false,
  finalizing: false,
  speaking: false,
  summary: null,
  aiEnabled: true,

  setText: (text) => set({ text }),
  setMessages: (messages) => set({ messages: typeof messages === 'function' ? messages(get().messages) : messages }),
  setRisk: (risk) => set({ risk }),
  setLoading: (loading) => set({ loading }),
  setRecording: (recording) => set({ recording }),
  setFinalizing: (finalizing) => set({ finalizing }),
  setSummary: (summary) => set({ summary }),

  send: async (messageText?: string) => {
    const { type, aiEnabled, conversationId, setMessages, setRisk, setText, setLoading } = get();
    const userMsg = (messageText ?? get().text).trim();
    if (!userMsg || !conversationId) return;
    if (messageText === undefined) setText('');
    setMessages((m) => [...m, { id: String(Date.now()), role: 'user', content: userMsg }]);
    setLoading(true);

    if (type === 'reflective_journal' && !aiEnabled) {
      setMessages((m) => [...m, { id: String(Date.now() + 1), role: 'assistant', content: i18n.t('journal.aiDisabledBody', 'AI is currently disabled. Please enable it in settings.') }]);
      setLoading(false);
      return;
    }

    const ruleHit = scanText(userMsg);
    if (ruleHit.risk) {
      setRisk(true);
      setLoading(false);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      setMessages((m) => [...m, { id: String(Date.now() + 1), role: 'assistant', content: i18n.t('journal.processingInput', 'Processing your inputs...') }]);
    }, 5000);

    try {
      if (!orchestratorInstance) orchestratorInstance = new Orchestrator();
      const result = await orchestratorInstance.processUserTurn(userMsg, conversationId, type);
      clearTimeout(fallbackTimer);

      if (result?.risk) {
        setRisk(true);
        setLoading(false);
        return;
      }

      if (result?.reply) {
        setMessages((m) => [...m, { id: String(Date.now() + 2), role: 'assistant', content: result.reply as string }]);
        if (type === 'socratic_questioning' && result.finalizeData?.habit_title) {
          setTimeout(() => get().handleFinalize(), 1500);
        }
      }
    } catch {
      clearTimeout(fallbackTimer);
      setMessages((m) => [...m, { id: String(Date.now() + 3), role: 'assistant', content: i18n.t('journal.somethingWentWrong', 'Something went wrong.') }]);
    } finally {
      setLoading(false);
    }
  },

  handleVoicePress: async () => {
    const { recording, type, aiEnabled, setText, setRecording } = get();
    if (recording) return;
    if (type === 'reflective_journal' && !aiEnabled) return;
    if (!sttInstance) {
      sttInstance = lifecycle.getStt();
    }
    if (!sttInstance.isLoaded()) {
      await lifecycle.loadForStt();
    }

    setRecording(true);
    try {
      const result = await sttInstance.transcribe(new Blob(['mock audio']));
      if (result?.text) {
        setText(result.text);
      }
    } catch {
      Alert.alert(i18n.t('journal.voiceError', 'Voice Error'), i18n.t('journal.couldNotTranscribe', 'Could not transcribe audio.'));
    } finally {
      setRecording(false);
    }
  },

  handleSkip: () => {
    if (get().type !== 'socratic_questioning') return;
    get().send('skip');
  },

  handleFinalize: async () => {
    const { conversationId, finalizing, type, onFinalizeSuccess, setFinalizing, setSummary } = get();
    if (!conversationId || finalizing) return;
    setFinalizing(true);
    try {
      if (!orchestratorInstance) orchestratorInstance = new Orchestrator();
      await orchestratorInstance.finalizeConversation(conversationId, type);
      const lastAnalysis = await db.query.localEntryAnalysis.findFirst({
        where: eq(localEntryAnalysis.conversationId, conversationId),
      });
      const allMessages = await getMessages(conversationId);
      const assistantMessages = allMessages.filter((m: any) => m.role === 'assistant').map((m: any) => m.content);
      const summaryText = assistantMessages.length > 0 ? assistantMessages[assistantMessages.length - 1] : 'Conversation saved.';
      setSummary({
        mood: lastAnalysis?.moodRating ?? 0,
        tone: lastAnalysis?.emotionDetected ?? 'Neutral',
        text: summaryText,
      });
      Alert.alert(i18n.t('common.ok', 'OK'), type === 'socratic_questioning' ? i18n.t('journal.habitCreated', 'Habit created!') : i18n.t('journal.journalEntrySaved', 'Journal entry saved.'));
      if (onFinalizeSuccess) {
        onFinalizeSuccess();
      }
    } catch {
      Alert.alert(i18n.t('common.error', 'Error'), type === 'socratic_questioning' ? i18n.t('journal.failedCreateHabit', 'Failed to create habit.') : i18n.t('journal.failedSaveJournal', 'Failed to save journal entry.'));
    } finally {
      setFinalizing(false);
    }
  },

  handleSpeak: (speakText: string) => {
    if (Platform.OS === 'web') return;
    set({ speaking: true });
    Speech.speak(speakText, {
      onDone: () => set({ speaking: false }),
      onError: () => set({ speaking: false }),
    });
  },

  handleStopSpeaking: () => {
    Speech.stop();
    set({ speaking: false });
  },

  initSession: async (userId: string, type: string, triggerReason?: string, onFinalizeSuccess?: () => void) => {
    const settings = useSettingsStore.getState();

    set({
      type,
      triggerReason,
      onFinalizeSuccess,
      aiEnabled: settings.aiAccessEnabled ?? true,
      text: '',
      messages: [],
      loading: false,
      risk: false,
      conversationId: null,
      recording: false,
      finalizing: false,
      speaking: false,
      summary: null,
    });

    if (type === 'reflective_journal' && !(settings.aiAccessEnabled ?? true)) {
      const session = await startSession(userId, type, triggerReason);
      set({ conversationId: session.id, messages: await getMessages(session.id) });
      return;
    }

    await lifecycle.loadForConversation(i18n.language as 'en' | 'ar');
    const safetyCheck = await loadSafetyTree();
    const reason = triggerReason ?? '';
    if (scanText(reason).risk) {
      set({ risk: true });
      return;
    }
    const session = await startSession(userId, type, triggerReason);
    set({ conversationId: session.id, messages: await getMessages(session.id) });
  },

  cleanup: () => {
    Speech.stop();
    lifecycle.unloadForConversation();
    orchestratorInstance = null;
    sttInstance = null;
    set({
      text: '',
      messages: [],
      loading: false,
      risk: false,
      conversationId: null,
      recording: false,
      finalizing: false,
      speaking: false,
      summary: null,
      aiEnabled: true,
    });
  },
}));
