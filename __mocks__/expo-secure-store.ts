const getItemAsync = jest.fn(() => Promise.resolve(null));
const setItemAsync = jest.fn(() => Promise.resolve(undefined));
const deleteItemAsync = jest.fn(() => Promise.resolve(undefined));

export default { getItemAsync, setItemAsync, deleteItemAsync };
export { getItemAsync, setItemAsync, deleteItemAsync };
