const mock = jest.fn(() => ({ timeZone: 'UTC' }));
export const getLocales = mock;
export default { getLocales: mock };
