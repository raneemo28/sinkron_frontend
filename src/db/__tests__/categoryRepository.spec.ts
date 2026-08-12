import { getCategories, createCategory, updateCategory, deleteCategory } from '../repositories/categoryRepository';
import { db } from '../client';

jest.mock('../client', () => ({
  db: {
    query: {
      localCategory: { findMany: jest.fn(), findFirst: jest.fn() },
    },
    insert: jest.fn(() => ({ values: jest.fn() })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn() })) })),
    delete: jest.fn(() => ({ where: jest.fn() })),
  },
}));

jest.mock('../utils/id', () => ({
  createId: () => 'test-id',
}));

jest.mock('../schema', () => ({
  localCategory: { id: {}, name: {}, description: {}, hasHabits: {}, isSynced: {}, serverId: {}, createdAt: {} },
  syncQueue: { id: {}, entityType: {}, entityId: {}, action: {}, payload: {} },
}));

describe('categoryRepository', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getCategories', () => {
    it('should call db.query.localCategory.findMany', async () => {
      (db.query.localCategory.findMany as jest.Mock).mockResolvedValue([]);
      await getCategories();
      expect(db.query.localCategory.findMany).toHaveBeenCalled();
    });
  });

  describe('createCategory', () => {
    it('should insert a new category and enqueue sync', async () => {
      await createCategory('Health');
      expect(db.insert).toHaveBeenCalledTimes(2);
    });
  });

  describe('updateCategory', () => {
    it('should update category name and enqueue sync', async () => {
      await updateCategory('cat1', 'Wellness');
      expect(db.update).toHaveBeenCalled();
      expect(db.insert).toHaveBeenCalled();
    });
  });

  describe('deleteCategory', () => {
    it('should delete the category and enqueue sync', async () => {
      await deleteCategory('cat1');
      expect(db.delete).toHaveBeenCalled();
      expect(db.insert).toHaveBeenCalled();
    });
  });
});