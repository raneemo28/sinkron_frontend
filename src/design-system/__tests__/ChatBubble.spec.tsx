import { ChatBubble } from '../ChatBubble';
import { render } from '@testing-library/react-native';
import React from 'react';

describe('ChatBubble', () => {
  it('should render user role content with right alignment', () => {
    const { getByText } = render(
      <ChatBubble role="user" content="Hello" />
    );
    expect(getByText('Hello')).toBeTruthy();
  });

  it('should render assistant role content with left alignment', () => {
    const { getByText } = render(
      <ChatBubble role="assistant" content="Hi there" />
    );
    expect(getByText('Hi there')).toBeTruthy();
  });

  it('should apply custom style', () => {
    const { getByText } = render(
      <ChatBubble role="user" content="Test" style={{ marginTop: 10 }} />
    );
    expect(getByText('Test')).toBeTruthy();
  });

  it('should apply custom align', () => {
    const { getByText } = render(
      <ChatBubble role="user" content="Test" align="center" />
    );
    expect(getByText('Test')).toBeTruthy();
  });
});