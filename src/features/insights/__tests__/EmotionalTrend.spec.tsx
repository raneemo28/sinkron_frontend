import React from 'react';
import { render, waitFor } from '@testing-library/react-native';
import EmotionalTrend from '../EmotionalTrend';
import { db } from '../../../db/client';
import { localEntryAnalysis } from '../../../db/schema';
import { eq } from 'drizzle-orm';

jest.mock('../../../db/client', () => ({
  db: {
    query: {
      localEntryAnalysis: { findMany: jest.fn() },
    },
  },
}));

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
}));

jest.mock('../../../i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn() },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
  }),
}));

const mockDb = db as any;

describe('EmotionalTrend', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.query.localEntryAnalysis.findMany.mockResolvedValue([]);
  });

  it('should render empty state when no data', async () => {
    const { getByText } = render(<EmotionalTrend />);
    await waitFor(() => {
      expect(getByText('dashboard.noEntriesYet')).toBeTruthy();
    });
  });

  it('should render chart when data exists', async () => {
    const now = new Date();
    mockDb.query.localEntryAnalysis.findMany.mockResolvedValue([
      { id: '1', moodRating: 0.5, createdAt: now.toISOString() },
      { id: '2', moodRating: -0.3, createdAt: now.toISOString() },
    ]);

    const { getByText } = render(<EmotionalTrend />);
    await waitFor(() => {
      expect(getByText('dashboard.emotionalTrend')).toBeTruthy();
    });
  });
});