const mock = jest.fn(() => Promise.resolve(true));
export const useFonts = mock;
export default { useFonts: mock };
