import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';

// Inlines the wordmark SVG symbol so the logo can be recoloured with CSS.
const logoSymbol = () => ({
  name: 'logo-symbol',
  transformIndexHtml: (html) => html.replace('<!--LOGO_SYMBOL-->', readFileSync('src/logo-paths.html', 'utf8') + readFileSync('src/loader.html', 'utf8')),
});

export default defineConfig({
  base: './',
  plugins: [logoSymbol()],
  build: { rollupOptions: { input: { main: 'index.html', game: 'game.html', fix: 'fix.html', build: 'build.html' } }, outDir: 'dist', assetsInlineLimit: 0, cssCodeSplit: true },
});
