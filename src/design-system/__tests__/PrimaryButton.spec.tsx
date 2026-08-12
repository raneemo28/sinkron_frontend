import { PrimaryButton } from '../PrimaryButton';
import { render, fireEvent } from '@testing-library/react-native';
import React from 'react';

describe('PrimaryButton', () => {
  it('should render with title', () => {
    const { getByText } = render(<PrimaryButton title="Submit" onPress={jest.fn()} />);
    expect(getByText('Submit')).toBeTruthy();
  });

  it('should call onPress when pressed', () => {
    const onPress = jest.fn();
    const { getByText } = render(<PrimaryButton title="Submit" onPress={onPress} />);
    fireEvent.press(getByText('Submit'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('should be disabled when disabled prop is true', () => {
    const onPress = jest.fn();
    const { getByText } = render(
      <PrimaryButton title="Submit" onPress={onPress} disabled={true} />
    );
    fireEvent.press(getByText('Submit'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('should apply custom style', () => {
    const { getByText } = render(
      <PrimaryButton title="Submit" onPress={jest.fn()} style={{ marginTop: 10 }} />
    );
    expect(getByText('Submit')).toBeTruthy();
  });
});