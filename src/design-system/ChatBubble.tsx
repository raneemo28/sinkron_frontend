import React from 'react';
import { View, Text, StyleSheet, Image, ViewStyle } from 'react-native';
import { colors, spacing, radii } from './tokens';

interface ChatBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  style?: ViewStyle;
  align?: 'flex-start' | 'flex-end' | 'center';
}

export function ChatBubble({ role, content, style, align }: ChatBubbleProps) {
  const isAssistant = role === 'assistant';
  
  return (
    <View style={[styles.bubbleWrapper, isAssistant ? styles.assistantWrapper : styles.userWrapper, style]}>
      {isAssistant && (
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>🤖</Text>
        </View>
      )}
      <View style={[styles.bubble, isAssistant ? styles.assistantBubble : styles.userBubble]}>
        <Text style={[styles.bubbleText, isAssistant ? styles.assistantText : styles.userText]}>
          {content}
        </Text>
        <Text style={[styles.timestamp, isAssistant ? styles.assistantTime : styles.userTime]}>
          09:42 AM
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bubbleWrapper: { flexDirection: 'row', marginVertical: spacing.xs, maxWidth: '85%' },
  assistantWrapper: { alignSelf: 'flex-start', alignItems: 'flex-end' },
  userWrapper: { alignSelf: 'flex-end', justifyContent: 'flex-end' },
  avatarContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F2F4F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
    borderWidth: 1,
    borderColor: '#E4E7EC',
  },
  avatarText: { fontSize: 14 },
  bubble: { padding: spacing.md, borderRadius: 16, elevation: 1 },
  assistantBubble: {
    backgroundColor: '#F2F4F7',
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: '#1E3E8C',
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  assistantText: { color: '#101828' },
  userText: { color: '#FFFFFF' },
  timestamp: { fontSize: 9, marginTop: 4, alignSelf: 'flex-end' },
  assistantTime: { color: '#667085' },
  userTime: { color: '#98A2B3' },
});