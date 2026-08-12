const mock = { addEventListener: jest.fn(() => ({ remove: jest.fn() })), isConnected: { current: { isConnected: true } } };
export default mock;
