import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { CommitmentModal } from '../CommitmentModal';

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

describe('CommitmentModal', () => {
  it('should render create modal', () => {
    const { getByText } = render(
      <CommitmentModal title="calendar.newCommitment" onCreate={jest.fn()} onClose={jest.fn()} t={(k: string) => k} />
    );
    expect(getByText('calendar.newCommitment')).toBeTruthy();
  });

  it('should render edit modal', () => {
    const commitment = {
      id: 'commit-1',
      title: 'Existing',
      startTime: '09:00',
      endTime: '10:00',
      daysOfWeek: 'MON',
    };
    const { getByText, getByDisplayValue } = render(
      <CommitmentModal title="calendar.editCommitment" commitment={commitment} onUpdate={jest.fn()} onDelete={jest.fn()} onClose={jest.fn()} t={(k: string) => k} />
    );
    expect(getByText('calendar.editCommitment')).toBeTruthy();
    expect(getByDisplayValue('Existing')).toBeTruthy();
  });

  it('should call onCreate when saving', async () => {
    const onCreate = jest.fn();
    const { getByPlaceholderText, getByText } = render(
      <CommitmentModal title="calendar.newCommitment" onCreate={onCreate} onClose={jest.fn()} t={(k: string) => k} />
    );

    fireEvent.changeText(getByPlaceholderText('calendar.title'), 'New Commitment');
    fireEvent.changeText(getByPlaceholderText('calendar.duration'), '60');
    fireEvent.changeText(getByPlaceholderText('calendar.intensity'), '5');
    fireEvent.press(getByText('calendar.save'));

    await waitFor(() => {
      expect(onCreate).toHaveBeenCalledWith('New Commitment', '60', 5);
    });
  });

  it('should call onUpdate when editing', async () => {
    const onUpdate = jest.fn();
    const commitment = {
      id: 'commit-1',
      title: 'Existing',
      startTime: '09:00',
      endTime: '10:00',
      daysOfWeek: 'MON',
    };

    const { getByPlaceholderText, getByText } = render(
      <CommitmentModal title="calendar.editCommitment" commitment={commitment} onUpdate={onUpdate} onClose={jest.fn()} t={(k: string) => k} />
    );

    fireEvent.changeText(getByPlaceholderText('calendar.title'), 'Updated');
    fireEvent.press(getByText('calendar.save'));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith('commit-1', 'Updated', '09:00', '10:00', 'MON', 1);
    });
  });

  it('should call onDelete when deleting', async () => {
    const onDelete = jest.fn();
    const commitment = {
      id: 'commit-1',
      title: 'Existing',
      startTime: '09:00',
      endTime: '10:00',
      daysOfWeek: 'MON',
    };
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText } = render(
      <CommitmentModal title="calendar.editCommitment" commitment={commitment} onUpdate={jest.fn()} onDelete={onDelete} onClose={jest.fn()} t={(k: string) => k} />
    );

    fireEvent.press(getByText('calendar.delete'));

    await waitFor(() => {
      expect(onDelete).toHaveBeenCalledWith('commit-1');
    });

    alertSpy.mockRestore();
  });

  it('should call onClose when cancel is pressed', () => {
    const onClose = jest.fn();
    const { getByText } = render(
      <CommitmentModal title="calendar.newCommitment" onCreate={jest.fn()} onClose={onClose} t={(k: string) => k} />
    );

    fireEvent.press(getByText('calendar.cancel'));
    expect(onClose).toHaveBeenCalled();
  });
});
