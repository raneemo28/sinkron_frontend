import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../app/providers/AuthProvider';
import { useConversationStore } from '../../../store/conversationStore';
import i18n from '../../../i18n';

export interface UseConversationProps {
  type: string;
  triggerReason?: string;
  onFinalizeSuccess?: () => void;
}

export function useConversation({ type, triggerReason, onFinalizeSuccess }: UseConversationProps) {
  const { user } = useAuth();
  const userId = user?.id ?? 'local_user';
  const store = useConversationStore();

  useEffect(() => {
    store.initSession(userId, type, triggerReason, onFinalizeSuccess);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background' || state === 'inactive') {
        const lifecycle = require('../../../ai/lifecycle/modelLifecycle').ModelLifecycleManager.getInstance();
        lifecycle.unloadForConversation();
        const Speech = require('expo-speech');
        Speech.stop();
      } else if (state === 'active') {
        const lifecycle = require('../../../ai/lifecycle/modelLifecycle').ModelLifecycleManager.getInstance();
        lifecycle.loadForConversation(i18n.language as 'en' | 'ar');
      }
    });

    return () => {
      subscription.remove();
      store.cleanup();
    };
  }, []);

  return {
    text: store.text,
    setText: store.setText,
    messages: store.messages,
    setMessages: store.setMessages,
    loading: store.loading,
    risk: store.risk,
    setRisk: store.setRisk,
    conversationId: store.conversationId,
    recording: store.recording,
    setRecording: store.setRecording,
    finalizing: store.finalizing,
    speaking: store.speaking,
    summary: store.summary,
    send: store.send,
    handleVoicePress: store.handleVoicePress,
    handleSkip: store.handleSkip,
    handleFinalize: store.handleFinalize,
    handleSpeak: store.handleSpeak,
    handleStopSpeaking: store.handleStopSpeaking,
    headerTitle: type === 'socratic_questioning' ? i18n.t('journal.socraticFlow') : i18n.t('journal.reflectiveJournal'),
    finalizeText: store.finalizing ? i18n.t('journal.saving') : type === 'socratic_questioning' ? i18n.t('journal.createHabit') : i18n.t('journal.saveEntry'),
    aiEnabled: store.aiEnabled,
    showDeviceWarning: store.showDeviceWarning,
    dismissDeviceWarning: store.dismissDeviceWarning,
  };
}




