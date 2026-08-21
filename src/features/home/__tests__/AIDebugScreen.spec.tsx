import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import AIDebugScreen from '../AIDebugScreen';

jest.mock('../../../ai/lifecycle/modelLifecycle', () => ({
  ModelLifecycleManager: {
    getInstance: () => ({
      getLoadedModels: () => [],
      getLlm: () => ({ isLoaded: () => false }),
      getClassifier: () => ({ isLoaded: () => false }),
      getStt: () => ({ isLoaded: () => false }),
      getTts: () => ({ isLoaded: () => false }),
      unloadForConversation: jest.fn(),
      loadForConversation: jest.fn(),
      unloadModel: jest.fn(),
      loadModel: jest.fn(),
    }),
  },
}));

jest.mock('../../../ai/orchestrator', () => ({
  Orchestrator: jest.fn().mockImplementation(() => ({
    processUserTurn: jest.fn(),
  })),
}));

jest.mock('../../../ai/utils/performance', () => ({
  performanceTracker: {
    recordMemory: jest.fn(),
    getLatestMemory: () => null,
    getMetrics: () => [],
    getAverageLatency: () => 0,
  },
  InferenceMetrics: {},
  MemorySnapshot: {},
}));

jest.mock('../../../ai/stt/mockSttService', () => ({
  SttService: jest.fn().mockImplementation(() => ({
    isLoaded: () => false,
    transcribe: jest.fn(),
  })),
}));

jest.mock('../../../ai/tts/mockTtsService', () => ({
  TtsService: jest.fn().mockImplementation(() => ({
    isLoaded: () => false,
    speak: jest.fn(),
  })),
}));

jest.mock('../../../ai/safety/mockClassifier', () => ({
  ClassifierService: jest.fn().mockImplementation(() => ({
    isLoaded: () => false,
    classify: jest.fn(),
  })),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

describe('AIDebugScreen', () => {
  it('should render AI debug screen', () => {
    const { getAllByText } = render(<AIDebugScreen />);
    expect(getAllByText('AI Pipeline Debug').length).toBeGreaterThan(0);
  });

  it('should render model status section', () => {
    const { getByText } = render(<AIDebugScreen />);
    expect(getByText('dashboard.modelStatus')).toBeTruthy();
  });

  it('should render live test section', () => {
    const { getByText } = render(<AIDebugScreen />);
    expect(getByText('Live Test')).toBeTruthy();
  });
});
