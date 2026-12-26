// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    // Edge Function entry points are Deno code with their own import map.
    ignores: ['dist/*', 'supabase/functions/*/index.ts'],
  },
]);
