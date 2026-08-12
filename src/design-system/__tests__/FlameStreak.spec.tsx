import { FlameStreak } from '../FlameStreak';
import { render } from '@testing-library/react-native';
import React from 'react';

describe('FlameStreak', () => {
  it('should render the count', () => {
    const { getByText } = render(<FlameStreak count={5} />);
    expect(getByText('5')).toBeTruthy();
  });

  it('should render the label when provided', () => {
    const { getByText } = render(<FlameStreak count={3} label="Day Streak" />);
    expect(getByText('Day Streak')).toBeTruthy();
  });

  it('should not render label when not provided', () => {
    const { queryByText } = render(<FlameStreak count={1} />);
    expect(queryByText('Day Streak')).toBeNull();
  });
});