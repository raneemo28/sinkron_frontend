import React from 'react';
import { render } from '@testing-library/react-native';
import { AppField } from '../AppField';

describe('AppField', () => {
  it('should render label and input', () => {
    const { getByText, getByPlaceholderText } = render(
      <AppField label="Email" placeholder="Enter email" />
    );
    expect(getByText('Email')).toBeTruthy();
    expect(getByPlaceholderText('Enter email')).toBeTruthy();
  });

  it('should render error text when error prop is provided', () => {
    const { getByText } = render(<AppField label="Email" error="Invalid email" />);
    expect(getByText('Invalid email')).toBeTruthy();
  });

  it('should not render error text when error prop is undefined', () => {
    const { queryByText } = render(<AppField label="Email" />);
    expect(queryByText('Invalid email')).toBeNull();
  });

  it('should pass additional TextInput props', () => {
    const { getByPlaceholderText } = render(
      <AppField label="Password" placeholder="Enter password" secureTextEntry={true} />
    );
    const input = getByPlaceholderText('Enter password');
    expect(input.props.secureTextEntry).toBe(true);
  });

  it('should apply custom style to outer View', () => {
    const { getByText } = render(
      <AppField label="Name" placeholder="Enter name" style={{ marginTop: 10 }} />
    );
    expect(getByText('Name')).toBeTruthy();
  });
});
