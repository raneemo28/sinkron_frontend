import { DBProvider } from '../DBProvider';
import { render, waitFor } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

jest.mock('../../../db/client', () => ({
  db: {
    select: jest.fn(() => ({ from: jest.fn(() => ({ where: jest.fn(() => []) })) })),
  },
  initializeDatabase: jest.fn().mockResolvedValue(undefined),
}));

describe('DBProvider', () => {
  it('should render children', async () => {
    const { getByText } = render(<DBProvider><Text>Child</Text></DBProvider>);
    await waitFor(() => getByText('Child'));
  });
});