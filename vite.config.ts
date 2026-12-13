import { copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained HTML file (all JS and CSS inlined), so it plays straight from
// disk in any browser, from any static host, and from Game Vibes. After each build it is copied to
// the repo root as index.html, the file Game Vibes and a double-click open.
const publishToRoot = (): Plugin => ({
  name: 'publish-to-root',
  apply: 'build',
  closeBundle() {
    copyFileSync(resolve(__dirname, 'dist/index.html'), resolve(__dirname, 'index.html'));
  },
});

export default defineConfig({
  root: resolve(__dirname, 'src'),
  base: './',
  plugins: [react(), viteSingleFile(), publishToRoot()],
  build: { outDir: resolve(__dirname, 'dist'), emptyOutDir: true },
  test: {
    root: __dirname,
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'node',
  },
});
