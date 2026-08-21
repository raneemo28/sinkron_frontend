import { create } from 'zustand';
import { Alert, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Speech from 'expo-speech';
import { Orchestrator } from '../ai/orchestrator';
import { scanText, loadSafetyTree } from '../ai/safety/ruleEngine';
import { ModelLifecycleManager } from '../ai/lifecycle/modelLifecycle';
import { SttService } from '../ai/stt/mockSttService';
import { startSession, getMessages } from '../db/repositories/conversationRepository';
import { db } from '../db/client';
import { localEntryAnalysis, localMessage } from '../db/schema';
import { eq } from 'drizzle-orm';
import { useSettingsStore } from './settingsStore';
import i18n from '../i18n';
import { getDeviceTier, shouldLoadRealModels } from '../utils/deviceCapability';
import { STREAK, CRISIS } from '../constants';

const CRISIS_BLOCK_KEY = 'crisis_blocked_until';
const CRISIS_BLOCK_DAYS = 2;

async function loadCrisisBlock(): Promise<number | null> {
  const raw = await SecureStore.getItemAsync(CRISIS_BLOCK_KEY);
  if (!raw) return null;
  const until = Number(raw);
  return Number.isFinite(until) ? until : null;
}

async function saveCrisisBlock(until: number): Promise<void> {
  await SecureStore.setItemAsync(CRISIS_BLOCK_KEY, String(until));
}

async function clearCrisisBlock(): Promise<void> {
  await SecureStore.deleteItemAsync(CRISIS_BLOCK_KEY);
}

function isCrisisBlocked(until: number | null): boolean {
  if (!until) return false;
  return Date.now() < until;
}

function getCrisisBlockRemaining(until: number | null): number | null {
  if (!until) return null;
  const remaining = until - Date.now();
  return remaining > 0 ? remaining : null;
}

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
  deviceTier: 'high' | 'medium' | 'low';
  showDeviceWarning: boolean;
  modelLoadError: 'ram' | 'network' | 'other' | null;
  modelLoadErrorShown: boolean;
  crisisBlockedUntil: number | null;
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
  dismissDeviceWarning: () => void;
  clearModelLoadError: () => void;
  dismissCrisis: () => void;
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
  deviceTier: 'medium',
  showDeviceWarning: false,
  modelLoadError: null,
  modelLoadErrorShown: false,
  crisisBlockedUntil: null,

  setText: (text: string) => set({ text }),
  setMessages: (messages) =>
    set({ messages: typeof messages === 'function' ? messages(get().messages) : messages }),
  setRisk: (risk: boolean) => set({ risk }),
  setLoading: (loading: boolean) => set({ loading }),
  setRecording: (recording: boolean) => set({ recording }),
  setFinalizing: (finalizing: boolean) => set({ finalizing }),
  setSummary: (summary) =>
    set({ summary: typeof summary === 'function' ? (summary as any)(get().summary) : summary }),

  dismissDeviceWarning: () => set({ showDeviceWarning: false }),

  clearModelLoadError: () => set({ modelLoadError: null }),

  dismissCrisis: async () => {
    const until = Date.now() + CRISIS.BLOCK_MS;
    await saveCrisisBlock(until);
    set({ risk: false, crisisBlockedUntil: until });
  },

   send: async (messageText?: string) => {
    const { crisisBlockedUntil } = get();
    const { type, aiEnabled, conversationId, setMessages, setRisk, setText, setLoading, deviceTier } = get();
    const userMsg = (messageText ?? get().text).trim();

    if (isCrisisBlocked(crisisBlockedUntil)) {
      const remaining = getCrisisBlockRemaining(crisisBlockedUntil);
      const hours = remaining ? Math.ceil(remaining / (1000 * 60 * 60)) : 0;
      Alert.alert(
        i18n.t('crisis.blockedTitle', 'Conversation Blocked'),
        i18n.t('crisis.blockedBody', 'This conversation is blocked for safety reasons. Please try again in {{hours}} hours.', { hours })
      );
      if (messageText === undefined) setText('');
      return;
    }

    console.log('[ConversationStore] send called, userMsg:', userMsg, 'conversationId:', conversationId, 'aiEnabled:', aiEnabled, 'deviceTier:', deviceTier);
    if (!userMsg || !conversationId) {
      if (messageText === undefined) setText('');
      return;
    }
    if (messageText === undefined) setText('');
    setMessages((m) => [...m, { id: String(Date.now()), role: 'user', content: userMsg }]);
    setLoading(true);

    if (type === 'reflective_journal' && !aiEnabled) {
      Alert.alert(
        i18n.t('journal.aiDisabledTitle', 'AI Disabled'),
        i18n.t('journal.aiDisabledBody', 'AI is currently disabled. Please enable it in settings.')
      );
      setLoading(false);
      return;
    }



    const ruleHit = scanText(userMsg);
    console.log('[ConversationStore] ruleHit:', ruleHit);
    if (ruleHit.risk) {
      const until = Date.now() + CRISIS.BLOCK_MS;
      saveCrisisBlock(until).catch(() => {});
      set({ risk: true, crisisBlockedUntil: until });
      setLoading(false);
      return;
    }

    const fallbackTimer = setTimeout(() => {
      setMessages((m) => [
        ...m,
        { id: String(Date.now() + 1), role: 'assistant', content: i18n.t('journal.processingInput', 'Processing your inputs...') },
      ]);
    }, 5000);

    try {
      const lifecycle = ModelLifecycleManager.getInstance();
      console.log('[ConversationStore] Models loaded — classifier:', lifecycle.isModelLoaded('classifier'), 'llm:', lifecycle.isModelLoaded('llm'));

      const { deviceTier } = get();
      if (!lifecycle.isModelLoaded('classifier') || !lifecycle.isModelLoaded('llm')) {
        if (!shouldLoadRealModels(deviceTier)) {
          console.log('[ConversationStore] Device cannot handle real models — loading mock only');
          await lifecycle.loadMockForConversation(i18n.language as 'en' | 'ar');
        } else {
          console.log('[ConversationStore] Loading models in foreground...');
          try {
            await Promise.race([
              lifecycle.loadForConversation(i18n.language as 'en' | 'ar'),
              new Promise((resolve) => setTimeout(resolve, 180000)),
            ]);
          } catch (e) {
            console.error('[ConversationStore] Foreground model loading failed:', e);
            if (lifecycle.getLlmFallbackUsed() && !get().modelLoadErrorShown) {
              const reason = lifecycle.getLlmFallbackReason() || 'other';
              set({
                modelLoadError: reason,
                modelLoadErrorShown: true,
              });
            }
            if (!lifecycle.isModelLoaded('classifier') || !lifecycle.isModelLoaded('llm')) {
              await lifecycle.loadMockForConversation(i18n.language as 'en' | 'ar');
            }
          }

          // If the timeout fired before real models finished loading,
          // wait for the in-flight download to complete or fall back to mock.
          if (!lifecycle.isModelLoaded('classifier') || !lifecycle.isModelLoaded('llm')) {
            console.log('[ConversationStore] Model loading timed out, waiting for in-flight download or falling back...');
            try {
              await Promise.race([
                lifecycle.loadForConversation(i18n.language as 'en' | 'ar'),
                new Promise((resolve) => setTimeout(resolve, 300000)),
              ]);
            } catch (e) {
              console.error('[ConversationStore] Extended model loading failed:', e);
            }
            if (!lifecycle.isModelLoaded('classifier') || !lifecycle.isModelLoaded('llm')) {
              await lifecycle.loadMockForConversation(i18n.language as 'en' | 'ar');
            }
          }
        }
        console.log('[ConversationStore] Model loading race completed');
      }

      if (!orchestratorInstance) orchestratorInstance = new Orchestrator();
      console.log('[ConversationStore] Calling processUserTurn...');
      const result = await orchestratorInstance.processUserTurn(userMsg, conversationId, type);
      console.log('[ConversationStore] processUserTurn result:', result);
      clearTimeout(fallbackTimer);

      if (result?.risk) {
        setRisk(true);
        setLoading(false);
        return;
      }

      if (result?.reply) {
        setMessages((m) => [
          ...m,
          { id: String(Date.now() + 2), role: 'assistant', content: result.reply as string },
        ]);

        // Auto-finalize when the real LLM produces a habit_title JSON block.
        // When in fallback mode the mock LLM cannot create habits, so we skip.
        if (
          type === 'socratic_questioning' &&
          result.finalizeData?.habit_title &&
          !lifecycle.getLlmFallbackUsed()
        ) {
          setTimeout(() => get().handleFinalize(), 1500);
        }
      }
    } catch (e) {
      clearTimeout(fallbackTimer);
      console.error('[ConversationStore] send failed:', e);
      Alert.alert(
        i18n.t('common.error', 'Error'),
        i18n.t('journal.somethingWentWrong', 'Something went wrong. Please try again.')
      );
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
      Alert.alert(
        i18n.t('journal.voiceError', 'Voice Error'),
        i18n.t('journal.couldNotTranscribe', 'Could not transcribe audio.')
      );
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
      const lastEntry =await db.query.localMessage.findFirst({
        where: eq(localMessage.conversationId, conversationId),
      });
      var lastAnalysis;
      if (lastEntry) {
        lastAnalysis = await db.query.localEntryAnalysis.findFirst({
        where: eq(localEntryAnalysis.messageId, lastEntry.id),
      });}
      const allMessages = await getMessages(conversationId);
      const assistantMessages = allMessages
        .filter((m: any) => m.role === 'assistant')
        .map((m: any) => m.content);
      const summaryText =
        assistantMessages.length > 0
          ? assistantMessages[assistantMessages.length - 1]
          : 'Conversation saved.';
      setSummary({
        mood: lastAnalysis?.moodRating ?? 0,
        tone: lastAnalysis?.emotionDetected ?? 'Neutral',
        text: summaryText,
      });
      Alert.alert(
        i18n.t('common.ok', 'OK'),
        type === 'socratic_questioning'
          ? i18n.t('journal.habitCreated', 'Habit created!')
          : i18n.t('journal.journalEntrySaved', 'Journal entry saved.')
      );
      if (onFinalizeSuccess) {
        onFinalizeSuccess();
      }
    } catch {
      Alert.alert(
        i18n.t('common.error', 'Error'),
        type === 'socratic_questioning'
          ? i18n.t('journal.failedCreateHabit', 'Failed to create habit.')
          : i18n.t('journal.failedSaveJournal', 'Failed to save journal entry.')
      );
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
    const tier = await getDeviceTier();

    set({
      type,
      triggerReason,
      onFinalizeSuccess,
      aiEnabled: settings.aiAccessEnabled ?? true,
      deviceTier: tier,
      showDeviceWarning: false,
      modelLoadError: null,
      modelLoadErrorShown: false,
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

    const session = await startSession(userId, type, triggerReason);
    set({ conversationId: session.id, messages: await getMessages(session.id) });

    await loadSafetyTree();
    const reason = triggerReason ?? '';
    if (scanText(reason).risk) {
      const until = Date.now() + CRISIS.BLOCK_MS;
      await saveCrisisBlock(until);
      set({ risk: true, crisisBlockedUntil: until });
      return;
    }

    const crisisUntil = await loadCrisisBlock();
    if (isCrisisBlocked(crisisUntil)) {
      set({ risk: true, crisisBlockedUntil: crisisUntil });
      return;
    }

    if (!shouldLoadRealModels(tier)) {
      set({ showDeviceWarning: true });
      return;
    }

    // ── Attempt model load (single attempt — no retries inside lifecycle) ──
    try {
      await lifecycle.loadForConversation(i18n.language as 'en' | 'ar');
    } catch (e) {
      console.error('[ConversationStore] Background model loading failed:', e);
      // The lifecycle manager already fell back to the mock LLM internally.
      // We just need to surface the right error message to the user.
    }

    // Show the appropriate banner based on why the fallback was triggered.
    if (lifecycle.getLlmFallbackUsed() && !get().modelLoadErrorShown) {
      const reason = lifecycle.getLlmFallbackReason() || 'other';
      set({
        modelLoadError: reason,
        modelLoadErrorShown: true,
      });
    }
  },

  cleanup: () => {
    Speech.stop();
    lifecycle.unloadForConversation();
    orchestratorInstance = null;
    sttInstance = null;
    clearCrisisBlock().catch(() => {});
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
      deviceTier: 'medium',
      showDeviceWarning: false,
      modelLoadError: null,
      modelLoadErrorShown: false,
      crisisBlockedUntil: null,
    });
  },
}));
