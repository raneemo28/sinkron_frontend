export const drizzle = jest.fn(() => ({
  query: {},
  insert: jest.fn(() => ({ values: jest.fn(() => Promise.resolve()) })),
  update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => Promise.resolve()) })) })),
  delete: jest.fn(() => ({ where: jest.fn(() => Promise.resolve()) })),
}));
