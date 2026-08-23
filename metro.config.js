const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// This is a monorepo root shared with the unrelated admin/ (Vite+Electron)
// project, plus supabase/ SQL migrations and docs/. Metro watches the whole
// project root by default, so edits to any of those unrelated trees were
// triggering a live reload of the Expo Go app -- excluding them here so only
// the actual mobile app's files can trigger a reload/rebuild.
const escapeForRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = ['admin', 'supabase', 'docs'].map(
  (dir) => new RegExp(`^${escapeForRegex(path.join(__dirname, dir))}.*$`),
);

module.exports = withNativeWind(config, { input: './global.css' });
