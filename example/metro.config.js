const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, "..");

const config = getDefaultConfig(projectRoot);

// Watch the parent package source
config.watchFolders = [monorepoRoot];

// Ensure all modules resolve from the example's node_modules only,
// so the parent src/ doesn't try to find its own react/react-native.
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, "node_modules"),
];

module.exports = config;
