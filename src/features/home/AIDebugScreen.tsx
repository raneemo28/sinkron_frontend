import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, Button, TouchableOpacity, AppState } from 'react-native';
import { colors, spacing, typography } from '../../design-system/tokens';
import { ModelLifecycleManager } from '../../ai/lifecycle/modelLifecycle';
import { Orchestrator } from '../../ai/orchestrator';
import { performanceTracker, InferenceMetrics, MemorySnapshot } from '../../ai/utils/performance';
import { SttService } from '../../ai/stt/mockSttService';
import { TtsService } from '../../ai/tts/mockTtsService';
import { ClassifierService } from '../../ai/safety/mockClassifier';
import { useTranslation } from 'react-i18next';

const lifecycle = ModelLifecycleManager.getInstance();

export default function AIDebugScreen() {
  const [input, setInput] = useState('');
  const [log, setLog] = useState<string[]>(['AI Pipeline Debug']);
  const [loading, setLoading] = useState(false);
  const [loadedModels, setLoadedModels] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<InferenceMetrics[]>([]);
  const [memory, setMemory] = useState<MemorySnapshot | null>(null);
  const [modelLatencies, setModelLatencies] = useState<Record<string, number>>({});
  const orchestratorRef = useRef<Orchestrator | null>(null);
  const { t } = useTranslation();

  useEffect(() => {
    orchestratorRef.current = new Orchestrator();
    refreshStatus();

    const interval = setInterval(() => {
      refreshStatus();
      performanceTracker.recordMemory();
      setMemory(performanceTracker.getLatestMemory());
    }, 2000);

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refreshStatus();
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
      lifecycle.unloadForConversation();
    };
  }, []);

  function refreshStatus() {
    setLoadedModels(lifecycle.getLoadedModels());
    setMetrics(performanceTracker.getMetrics());
    setModelLatencies({
      llm: performanceTracker.getAverageLatency('llm'),
      classifier: performanceTracker.getAverageLatency('classifier'),
    });
  }

  async function handleRun() {
    if (!input.trim()) return;
    setLoading(true);
    setLog((l) => [...l, `> ${input}`]);
    try {
      await lifecycle.loadForConversation();
      const result = await orchestratorRef.current?.processUserTurn(input.trim(), 'debug_session', 'reflective_journal');
      setLog((l) => [...l, `< ${JSON.stringify(result)}`]);
      refreshStatus();
    } catch (e) {
      setLog((l) => [...l, `! ${(e as Error)?.message ?? String(e)}`]);
    } finally {
      setLoading(false);
      setInput('');
    }
  }

  async function toggleModel(name: string, _service: any) {
    if (lifecycle.isModelLoaded(name)) {
      await lifecycle.unloadModel(name);
      setLog((l) => [...l, `[unload] ${name}`]);
    } else {
      await lifecycle.loadModel(name);
      setLog((l) => [...l, `[load] ${name}`]);
    }
    refreshStatus();
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.xl }}>
      <Text style={styles.title}>AI Pipeline Debug</Text>

      <ModelCard title={t('dashboard.modelStatus')} items={loadedModels} emptyText={t('dashboard.noModelsLoaded')} />

      <View style={styles.row}>
        <ModelToggle label="LLM (Qwen2.5)" loaded={lifecycle.getLlm().isLoaded()} onPress={() => toggleModel('llm', lifecycle.getLlm())} />
        <ModelToggle label="Classifier (BERT)" loaded={lifecycle.getClassifier().isLoaded()} onPress={() => toggleModel('classifier', lifecycle.getClassifier())} />
      </View>
      <View style={styles.row}>
        <ModelToggle label="STT (Whisper)" loaded={lifecycle.getStt().isLoaded()} onPress={() => toggleModel('stt', lifecycle.getStt())} />
        <ModelToggle label="TTS (Piper)" loaded={lifecycle.getTts().isLoaded()} onPress={() => toggleModel('tts', lifecycle.getTts())} />
      </View>

      <ModelCard title={t('dashboard.avgLatency')} items={Object.entries(modelLatencies).map(([k, v]) => `${k}: ${v.toFixed(0)}ms`)} emptyText={t('dashboard.noInferenceYet')} />

      <ModelCard title={t('dashboard.memory')} items={memory ? [`Used: ${(memory.usedJSHeapSize / 1024 / 1024).toFixed(1)} MB`, `Limit: ${(memory.jsHeapSizeLimit / 1024 / 1024).toFixed(0)} MB`] : []} emptyText={t('dashboard.collecting')} />

      <ModelCard title={t('dashboard.recentMetrics')} items={metrics.slice(-8).map((m) => `${m.modelName}: ${m.latencyMs}ms${m.tokensGenerated ? ` (${m.tokensGenerated} tokens)` : ''}`)} emptyText={t('dashboard.noInferenceYet')} />

      <Text style={styles.sectionTitle}>Live Test</Text>
      <ScrollView style={styles.log} contentContainerStyle={{ gap: spacing.xs }}>
        {log.map((line, idx) => (
          <Text key={idx} style={styles.logLine}>{line}</Text>
        ))}
      </ScrollView>

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder={t('dashboard.testInput')}
          placeholderTextColor={colors.textSecondary}
        />
        <Button title={loading ? '...' : t('dashboard.run')} onPress={handleRun} disabled={loading} />
      </View>
    </ScrollView>
  );
}

function ModelCard({ title, items, emptyText }: { title: string; items: string[]; emptyText: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {items.length === 0 ? <Text style={styles.cardEmpty}>{emptyText}</Text> : items.map((item, idx) => (
        <Text key={idx} style={styles.cardItem}>{item}</Text>
      ))}
    </View>
  );
}

function ModelToggle({ label, loaded, onPress }: { label: string; loaded: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity style={[styles.toggleCard, loaded && styles.toggleCardActive]} onPress={onPress}>
      <Text style={[styles.toggleLabel, loaded && styles.toggleLabelActive]}>{label}</Text>
      <Text style={[styles.toggleStatus, loaded && styles.toggleStatusActive]}>{loaded ? 'LOADED' : 'UNLOADED'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg },
  title: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  cardTitle: { ...typography.overline, color: colors.textSecondary, marginBottom: spacing.sm },
  cardItem: { fontFamily: 'monospace', fontSize: 13, color: colors.textPrimary, marginBottom: 2 },
  cardEmpty: { ...typography.caption, color: colors.textSecondary, fontStyle: 'italic' },
  toggleCard: { flex: 1, backgroundColor: colors.surface, borderRadius: 12, padding: spacing.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center' },
  toggleCardActive: { borderColor: colors.accentBlue, backgroundColor: colors.accentBlueLight },
  toggleLabel: { ...typography.body, color: colors.textPrimary, fontWeight: '600' },
  toggleLabelActive: { color: colors.accentBlue },
  toggleStatus: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  toggleStatusActive: { color: colors.accentBlue, fontWeight: '700' },
  sectionTitle: { ...typography.h3, color: colors.textPrimary, marginTop: spacing.md },
  log: { maxHeight: 200, backgroundColor: colors.surface, borderRadius: 8, padding: spacing.md, borderWidth: 1, borderColor: colors.border },
  logLine: { fontFamily: 'monospace', fontSize: 12, color: colors.textPrimary },
  inputRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary },
});
