module.exports = function (api) {
  api.cache(true);
  const isTest = process.env.NODE_ENV === 'test';
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      ...(isTest ? ['@babel/plugin-transform-dynamic-import'] : []),
      'react-native-reanimated/plugin',
    ],
  };
};
