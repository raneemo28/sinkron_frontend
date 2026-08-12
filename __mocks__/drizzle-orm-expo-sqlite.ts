export const drizzle = jest.fn(() => ({
  query: new Proxy({}, {
    get: () => ({
      findMany: jest.fn(() => Promise.resolve([])),
      findFirst: jest.fn(() => Promise.resolve(null)),
    }),
  }),
  insert: jest.fn(() => ({ values: jest.fn(() => Promise.resolve()) })),
  update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => Promise.resolve()) })) })),
  delete: jest.fn(() => ({ where: jest.fn(() => Promise.resolve()) })),
}));
