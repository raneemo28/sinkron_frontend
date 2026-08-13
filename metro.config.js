const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('gguf', 'txt');

if (config.resolver.blacklistRE) {
  const base = config.resolver.blacklistRE.source || config.resolver.blacklistRE.toString();
  config.resolver.blacklistRE = new RegExp(`${base}|\\.(gguf|onnx)$`);
} else {
  config.resolver.blacklistRE = /\.(gguf|onnx)$/;
}

module.exports = config;
