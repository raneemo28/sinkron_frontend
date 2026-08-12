const mock = jest.fn(() => ({
  getFirstAsync: jest.fn(() => Promise.resolve(null)),
  getAllAsync: jest.fn(() => Promise.resolve([])),
  runAsync: jest.fn(() => Promise.resolve()),
  execAsync: jest.fn(() => Promise.resolve()),
  execSync: jest.fn(() => Promise.resolve()),
}));
export default { openDatabaseSync: mock };
