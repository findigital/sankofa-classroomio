import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@cio\/core\/(.*)$/, replacement: path.resolve(__dirname, '../../packages/core/src') + '/$1' },
      { find: /^@cio\/utils\/(.*)$/, replacement: path.resolve(__dirname, '../../packages/utils/src') + '/$1' },
      { find: '@cio/utils', replacement: path.resolve(__dirname, '../../packages/utils/src/index.ts') }
    ]
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts']
  }
});
