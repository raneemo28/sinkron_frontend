jest.mock('@/store/conversationStore');
jest.mock('@/app/providers/AuthProvider');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn(), t: (key: string, fallback?: string) => key },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('@/ai/orchestrator', () => ({
  Orchestrator: jest.fn(),
}));

jest.mock('@/ai/lifecycle/modelLifecycle', () => ({
  ModelLifecycleManager: {
    getInstance: () => ({
      getLlm: () => ({ isLoaded: () => false }),
      getClassifier: () => ({ isLoaded: () => false }),
      getStt: () => ({ isLoaded: () => false }),
      getTts: () => ({ isLoaded: () => false }),
      loadMockForConversation: jest.fn(),
      loadForConversation: jest.fn(),
      unloadForConversation: jest.fn(),
      getLoadedModels: () => [],
    }),
  },
}));

jest.mock('@/ai/safety/ruleEngine', () => ({
  scanText: () => ({ risk: false }),
  loadSafetyTree: jest.fn(),
}));

jest.mock('@/ai/stt/mockSttService', () => ({
  SttService: jest.fn(),
}));

jest.mock('@/db/repositories/conversationRepository', () => ({
  startSession: jest.fn(),
  getMessages: jest.fn(),
}));

jest.mock('@/db/client', () => ({
  db: {
    query: {
      localMessage: { findFirst: jest.fn() },
      localEntryAnalysis: { findFirst: jest.fn() },
    },
  },
}));

jest.mock('@/utils/deviceCapability', () => ({
  getDeviceTier: jest.fn(() => 'medium'),
  shouldLoadRealModels: jest.fn(() => false),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

import { renderHook } from '@testing-library/react-native';
import { useConversation } from '../useConversation';
import { useAuth } from '@/app/providers/AuthProvider';
import { useConversationStore } from '@/store/conversationStore';

const mockUseAuth = useAuth as jest.Mock;
const mockUseConversationStore = useConversationStore as jest.Mock;

describe('useConversation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: { id: 'user-1' },
    });
  });

  it('should return store values', () => {
    mockUseConversationStore.mockReturnValue({
      text: '',
      messages: [],
      loading: false,
      risk: false,
      conversationId: 'conv-1',
      recording: false,
      finalizing: false,
      speaking: false,
      summary: null,
      aiEnabled: true,
      deviceTier: 'medium',
      showDeviceWarning: false,
      modelLoadError: null,
      modelLoadErrorShown: false,
      setText: jest.fn(),
      setMessages: jest.fn(),
      setRisk: jest.fn(),
      setLoading: jest.fn(),
      setRecording: jest.fn(),
      setFinalizing: jest.fn(),
      setSummary: jest.fn(),
      send: jest.fn(),
      handleVoicePress: jest.fn(),
      handleSkip: jest.fn(),
      handleFinalize: jest.fn(),
      handleSpeak: jest.fn(),
      handleStopSpeaking: jest.fn(),
      dismissDeviceWarning: jest.fn(),
      clearModelLoadError: jest.fn(),
      dismissCrisis: jest.fn(),
      initSession: jest.fn(() => Promise.resolve()),
      cleanup: jest.fn(),
    });

    const { result } = renderHook(() => useConversation({ type: 'reflective_journal' }));
    expect(result.current.text).toBe('');
    expect(result.current.messages).toEqual([]);
    expect(result.current.loading).toBe(false);
  });

  it('should call initSession on mount', () => {
    const initSession = jest.fn(() => Promise.resolve());
    mockUseConversationStore.mockReturnValue({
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
      initSession,
      cleanup: jest.fn(),
      setText: jest.fn(),
      setMessages: jest.fn(),
      setRisk: jest.fn(),
      setLoading: jest.fn(),
      setRecording: jest.fn(),
      setFinalizing: jest.fn(),
      setSummary: jest.fn(),
      send: jest.fn(),
      handleVoicePress: jest.fn(),
      handleSkip: jest.fn(),
      handleFinalize: jest.fn(),
      handleSpeak: jest.fn(),
      handleStopSpeaking: jest.fn(),
      dismissDeviceWarning: jest.fn(),
      clearModelLoadError: jest.fn(),
      dismissCrisis: jest.fn(),
    });

    renderHook(() => useConversation({ type: 'reflective_journal' }));

    expect(initSession).toHaveBeenCalledWith('user-1', 'reflective_journal', undefined, undefined);
  });

  it('should use local_user when no user', () => {
    mockUseAuth.mockReturnValue({
      user: null,
    });

    const initSession = jest.fn(() => Promise.resolve());
    mockUseConversationStore.mockReturnValue({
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
      initSession,
      cleanup: jest.fn(),
      setText: jest.fn(),
      setMessages: jest.fn(),
      setRisk: jest.fn(),
      setLoading: jest.fn(),
      setRecording: jest.fn(),
      setFinalizing: jest.fn(),
      setSummary: jest.fn(),
      send: jest.fn(),
      handleVoicePress: jest.fn(),
      handleSkip: jest.fn(),
      handleFinalize: jest.fn(),
      handleSpeak: jest.fn(),
      handleStopSpeaking: jest.fn(),
      dismissDeviceWarning: jest.fn(),
      clearModelLoadError: jest.fn(),
      dismissCrisis: jest.fn(),
    });

    renderHook(() => useConversation({ type: 'reflective_journal' }));

    expect(initSession).toHaveBeenCalledWith('local_user', 'reflective_journal', undefined, undefined);
  });

  it('should pass triggerReason and onFinalizeSuccess', () => {
    const initSession = jest.fn(() => Promise.resolve());
    mockUseConversationStore.mockReturnValue({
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
      initSession,
      cleanup: jest.fn(),
      setText: jest.fn(),
      setMessages: jest.fn(),
      setRisk: jest.fn(),
      setLoading: jest.fn(),
      setRecording: jest.fn(),
      setFinalizing: jest.fn(),
      setSummary: jest.fn(),
      send: jest.fn(),
      handleVoicePress: jest.fn(),
      handleSkip: jest.fn(),
      handleFinalize: jest.fn(),
      handleSpeak: jest.fn(),
      handleStopSpeaking: jest.fn(),
      dismissDeviceWarning: jest.fn(),
      clearModelLoadError: jest.fn(),
      dismissCrisis: jest.fn(),
    });

    const onFinalizeSuccess = jest.fn();
    renderHook(() => useConversation({ type: 'socratic_questioning', triggerReason: 'test', onFinalizeSuccess }));

    expect(initSession).toHaveBeenCalledWith('user-1', 'socratic_questioning', 'test', onFinalizeSuccess);
  });
});
