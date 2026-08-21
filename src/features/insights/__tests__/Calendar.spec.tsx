import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import Calendar from '../Calendar';
import { getCommitments, createCommitment, updateCommitment, deleteCommitment } from '../../../db/repositories/commitmentRepository';

jest.mock('../../../db/repositories/commitmentRepository');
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

const mockGetCommitments = getCommitments as jest.Mock;
const mockCreateCommitment = createCommitment as jest.Mock;
const mockUpdateCommitment = updateCommitment as jest.Mock;
const mockDeleteCommitment = deleteCommitment as jest.Mock;

describe('Calendar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCommitments.mockResolvedValue([]);
  });

  it('should render calendar', async () => {
    const { getByText } = render(<Calendar />);
    await waitFor(() => {
      expect(getByText('calendar.calendar')).toBeTruthy();
    });
  });

  it('should show empty calendar when no commitments', async () => {
    const { getByText } = render(<Calendar />);
    await waitFor(() => {
      expect(getByText('calendar.calendar')).toBeTruthy();
    });
  });

  it('should open create modal on cell press', async () => {
    mockGetCommitments.mockResolvedValue([]);
    const { getByText, getAllByRole } = render(<Calendar />);

    await waitFor(() => {
      expect(getByText('calendar.calendar')).toBeTruthy();
    });

    const cells = getAllByRole('button');
    if (cells.length > 0) {
      fireEvent.press(cells[0]);
    }
    
    expect(getByText('calendar.newCommitment')).toBeTruthy();
  });

  it('should create commitment', async () => {
    mockGetCommitments.mockResolvedValue([]);
    mockCreateCommitment.mockResolvedValue({ data: { id: 'commit-1' } });
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

    const { getByText, getByPlaceholderText, getAllByRole } = render(<Calendar />);

    await waitFor(() => {
      expect(getByText('calendar.calendar')).toBeTruthy();
    });

    const cells = getAllByRole('button');
    if (cells.length > 0) {
      fireEvent.press(cells[0]);
    }

    fireEvent.changeText(getByPlaceholderText('calendar.title'), 'Morning Meeting');
    fireEvent.press(getByText('calendar.save'));

    await waitFor(() => {
      expect(mockCreateCommitment).toHaveBeenCalled();
    });

    alertSpy.mockRestore();
  });
});
