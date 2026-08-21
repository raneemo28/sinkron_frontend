import React from 'react';
import { render, fireEvent, waitFor, getAllByText } from '@testing-library/react-native';
import { Alert } from 'react-native';
import CategoryManager from '../CategoryManager';
import { getCategories, createCategory, updateCategory, deleteCategory } from '@/db/repositories/categoryRepository';

jest.mock('@/db/repositories/categoryRepository');
jest.mock('@/i18n', () => ({
  __esModule: true,
  default: { language: 'en', changeLanguage: jest.fn(), t: (key: string, fallback?: string) => key },
  initLanguage: jest.fn(),
  setupLanguage: jest.fn(),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, fallback?: string) => key,
    i18n: { language: 'en' },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

const mockGetCategories = getCategories as jest.Mock;
const mockCreateCategory = createCategory as jest.Mock;
const mockUpdateCategory = updateCategory as jest.Mock;
const mockDeleteCategory = deleteCategory as jest.Mock;

describe('CategoryManager', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetCategories.mockResolvedValue([
      { id: 'cat-1', name: 'Health' },
      { id: 'cat-2', name: 'Fitness', hasHabits: true },
    ]);
  });

  it('should render categories', async () => {
    const { getByText } = render(<CategoryManager />);
    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });
  });

  it('should create a new category', async () => {
    mockCreateCategory.mockResolvedValue(undefined);
    const { getByPlaceholderText, getByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('categories.newCategoryName'), 'New Category');
    fireEvent.press(getByText('+'));

    await waitFor(() => {
      expect(mockCreateCategory).toHaveBeenCalledWith('New Category');
    });
  });

  it('should not create category with empty name', async () => {
    const { getByPlaceholderText, getByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    fireEvent.changeText(getByPlaceholderText('categories.newCategoryName'), '   ');
    fireEvent.press(getByText('+'));

    expect(mockCreateCategory).not.toHaveBeenCalled();
  });

  it('should open edit modal', async () => {
    const { getByText, getAllByPlaceholderText, getAllByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    const editButtons = getAllByText('categories.edit');
    fireEvent.press(editButtons[0]);

    const inputs = getAllByPlaceholderText('categories.newCategoryName');
    expect(inputs[inputs.length - 1].props.value).toBe('Health');
  });

  it('should update category', async () => {
    mockUpdateCategory.mockResolvedValue(undefined);
    const { getByText, getAllByPlaceholderText, getAllByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    const editButtons = getAllByText('categories.edit');
    fireEvent.press(editButtons[0]);
    const inputs = getAllByPlaceholderText('categories.newCategoryName');
    fireEvent.changeText(inputs[inputs.length - 1], 'Updated Health');
    fireEvent.press(getByText('common.save'));

    await waitFor(() => {
      expect(mockUpdateCategory).toHaveBeenCalledWith('cat-1', 'Updated Health');
    });
  });

  it('should not update category with empty name', async () => {
    const { getByText, getAllByPlaceholderText, getAllByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    const editButtons = getAllByText('categories.edit');
    fireEvent.press(editButtons[0]);
    const inputs = getAllByPlaceholderText('categories.newCategoryName');
    fireEvent.changeText(inputs[inputs.length - 1], '   ');
    fireEvent.press(getByText('common.save'));

    expect(mockUpdateCategory).not.toHaveBeenCalled();
  });

  it('should show alert when deleting category with habits', async () => {
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    const { getByText, getAllByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Fitness')).toBeTruthy();
    });

    const deleteButtons = getAllByText('common.delete');
    fireEvent.press(deleteButtons[0]);

    expect(alertSpy).toHaveBeenCalled();
    alertSpy.mockRestore();
  });

  it('should delete category without habits', async () => {
    mockDeleteCategory.mockResolvedValue(undefined);
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation((title, message, buttons) => {
      if (buttons && buttons[1]) {
        buttons[1].onPress?.();
      }
    });

    const { getByText, getAllByText } = render(<CategoryManager />);

    await waitFor(() => {
      expect(getByText('Health')).toBeTruthy();
    });

    const deleteButtons = getAllByText('common.delete');
    fireEvent.press(deleteButtons[0]);

    await waitFor(() => {
      expect(mockDeleteCategory).toHaveBeenCalledWith('cat-1');
    });

    alertSpy.mockRestore();
  });
});
