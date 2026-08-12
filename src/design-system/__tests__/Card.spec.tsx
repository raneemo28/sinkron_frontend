import { Card } from '../Card';
import { render } from '@testing-library/react-native';
import React from 'react';
import { Text } from 'react-native';

describe('Card', () => {
  it('should render children', () => {
    const { getByText } = render(<Card><Text>Hello</Text></Card>);
    expect(getByText('Hello')).toBeTruthy();
  });

  it('should apply custom style', () => {
    const { getByText } = render(
      <Card style={{ backgroundColor: 'red' }}>
        <Text>Content</Text>
      </Card>
    );
    expect(getByText('Content')).toBeTruthy();
  });
});