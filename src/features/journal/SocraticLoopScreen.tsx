import React, { useRef } from 'react';
import { View, Text, TextInput, FlatList, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { ChatBubble } from '../../design-system/ChatBubble';
import { CrisisCard } from '../../design-system/CrisisCard';
import { useNetListener } from '../../sync/netListener';
import { detectWritingDirection } from '../../i18n/writingDirection';
import { useTranslation } from 'react-i18next';
import i18n from '../../i18n';
import { useConversation } from './hooks/useConversation';
import { useConversationStore } from '../../store/conversationStore';
import { DeviceCapabilityWarning } from '../../design-system/components/DeviceCapabilityWarning';

type SocraticLoopScreenRoute = { params?: { triggerReason?: string } };
type SocraticLoopScreenNavigation = { goBack: () => void; navigate: (screen: string, params?: object) => void };

export default function SocraticLoopScreen({ route, navigation }: { route: SocraticLoopScreenRoute; navigation: SocraticLoopScreenNavigation }) {
  const triggerReason = route.params?.triggerReason;
  const { t } = useTranslation();
  const isRTL = i18n.language === 'ar';

  const {
    text,
    setText,
    messages,
    loading,
    risk,
    setRisk,
    recording,
    setRecording,
    send,
    handleVoicePress,
    handleSkip,
    handleFinalize,
    headerTitle,
    finalizeText,
    showDeviceWarning,
    dismissDeviceWarning,
  } = useConversation({
    type: 'socratic_questioning',
    triggerReason,
    onFinalizeSuccess: () => {
      setTimeout(() => {
        navigation.navigate('Habits');
      }, 1500);
    },
  });

  const flatListRef = useRef<FlatList>(null);
  useNetListener();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name={isRTL ? 'chevron-forward' : 'chevron-back'} size={24} color={colors.textInverse} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{headerTitle}</Text>
        <View style={styles.headerRight} />
      </View>

      {showDeviceWarning && (
        <DeviceCapabilityWarning onDismiss={dismissDeviceWarning} />
      )}
      {risk && <CrisisCard onDismiss={() => setRisk(false)} />}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
        renderItem={({ item }) => {
          const direction = detectWritingDirection(item.content);
          const align = direction === 'rtl' ? 'flex-start' : item.role === 'user' ? 'flex-end' : 'flex-start';
          return (
            <ChatBubble
              role={item.role as 'user' | 'assistant'}
              content={item.content}
              align={align}
            />
          );
        }}
      />

      {loading && (
        <View style={styles.typingRow}>
          <View style={styles.typingBubble}>
            <View style={styles.typingDot} />
            <View style={styles.typingDot} />
            <View style={styles.typingDot} />
          </View>
        </View>
      )}

      <View style={styles.inputRow}>
        <TouchableOpacity style={styles.skipBtn} onPress={handleSkip}>
          <Text style={styles.skipText}>{t('journal.skip')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.micBtn, recording && styles.micBtnActive]}
          onPressIn={handleVoicePress}
          onPressOut={() => setRecording(false)}
        >
          <Ionicons name="mic" size={20} color={recording ? colors.textInverse : colors.textPrimary} />
        </TouchableOpacity>
        <TextInput
          style={[styles.input, isRTL && styles.textRTL]}
          value={text}
          onChangeText={setText}
          placeholder={t('journal.typeMessage')}
          placeholderTextColor={colors.textSecondary}
          textAlign={isRTL ? 'right' : 'left'}
        />
        <TouchableOpacity 
          style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]} 
          onPress={() => send()}
          disabled={!text.trim()}
        >
          <Ionicons name="send" size={18} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.finalizeBtn} onPress={handleFinalize}>
        <Text style={styles.finalizeText}>{finalizeText}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, height: 56, backgroundColor: colors.primary, paddingTop: spacing.sm },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', color: colors.textInverse, ...typography.h3 },
  headerRight: { width: 40 },
  list: { padding: spacing.md, gap: spacing.sm },
  typingRow: { padding: spacing.sm, alignItems: 'center' },
  typingBubble: { flexDirection: 'row', backgroundColor: colors.chatAssistant, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 16, gap: 4 },
  typingDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.textSecondary },
  inputRow: { flexDirection: 'row', padding: spacing.md, gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, alignItems: 'center' },
  skipBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, backgroundColor: colors.border, borderRadius: radii.md },
  skipText: { color: colors.textPrimary, fontWeight: '600' },
  micBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  micBtnActive: { backgroundColor: colors.accentRed },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary, fontSize: 14 },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: colors.border },
  finalizeBtn: { margin: spacing.md, padding: spacing.md, backgroundColor: colors.accentBlue, borderRadius: radii.lg, alignItems: 'center' },
  finalizeText: { color: colors.textInverse, fontWeight: '700', fontSize: 16 },
  textRTL: { textAlign: 'right' },
});




