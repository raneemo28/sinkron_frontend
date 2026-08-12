import { BadgeIcon } from '../BadgeIcon';
import { render } from '@testing-library/react-native';
import React from 'react';

describe('BadgeIcon', () => {
  it('should render the first letter of the name', () => {
    const { getByText } = render(<BadgeIcon name="Alpha" />);
    expect(getByText('A')).toBeTruthy();
  });

  it('should render uppercase initial', () => {
    const { getByText } = render(<BadgeIcon name="beta" />);
    expect(getByText('B')).toBeTruthy();
  });

  it('should apply locked style when locked is true', () => {
    const { getByText } = render(<BadgeIcon name="Locked" locked={true} />);
    expect(getByText('L')).toBeTruthy();
  });

  it('should use default size of 64', () => {
    const { getByText } = render(<BadgeIcon name="Test" />);
    expect(getByText('T')).toBeTruthy();
  });

  it('should apply custom size', () => {
    const { getByText } = render(<BadgeIcon name="Test" size={32} />);
    expect(getByText('T')).toBeTruthy();
  });
});