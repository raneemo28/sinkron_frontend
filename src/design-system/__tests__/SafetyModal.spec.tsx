import SafetyModal from '../SafetyModal';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

describe('SafetyModal', () => {
  it('should render the safety support content', () => {
    const { getByText } = render(<SafetyModal onDismiss={jest.fn()} />);
    expect(getByText('Safety Support')).toBeTruthy();
  });

  it('should render emergency contacts', () => {
    const { getByText } = render(<SafetyModal onDismiss={jest.fn()} />);
    expect(getByText('Local Emergency')).toBeTruthy();
    expect(getByText('999')).toBeTruthy();
  });

  it('should call onDismiss when I am safe / Close is pressed', () => {
    const onDismiss = jest.fn();
    const { getByText } = render(<SafetyModal onDismiss={onDismiss} />);
    fireEvent.press(getByText('I am safe / Close'));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });
});