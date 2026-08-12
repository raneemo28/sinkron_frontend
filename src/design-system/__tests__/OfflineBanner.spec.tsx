import { OfflineBanner } from '../OfflineBanner';
import { render } from '@testing-library/react-native';
import React from 'react';

describe('OfflineBanner', () => {
  it('should render the offline message', () => {
    const { getByText } = render(<OfflineBanner />);
    expect(getByText('You are offline — changes will sync when connected')).toBeTruthy();
  });
});