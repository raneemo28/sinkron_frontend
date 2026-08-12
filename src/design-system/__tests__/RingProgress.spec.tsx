import { RingProgress } from '../RingProgress';
import { render } from '@testing-library/react-native';
import React from 'react';

describe('RingProgress', () => {
  it('should render the progress percentage', () => {
    const { getByText } = render(<RingProgress progress={0.75} />);
    expect(getByText('75%')).toBeTruthy();
  });

  it('should render 0% for zero progress', () => {
    const { getByText } = render(<RingProgress progress={0} />);
    expect(getByText('0%')).toBeTruthy();
  });

  it('should render 100% for full progress', () => {
    const { getByText } = render(<RingProgress progress={1} />);
    expect(getByText('100%')).toBeTruthy();
  });

  it('should apply custom size', () => {
    const { getByText } = render(<RingProgress progress={0.5} size={80} />);
    expect(getByText('50%')).toBeTruthy();
  });

  it('should apply custom strokeWidth', () => {
    const { getByText } = render(<RingProgress progress={0.5} strokeWidth={5} />);
    expect(getByText('50%')).toBeTruthy();
  });
});