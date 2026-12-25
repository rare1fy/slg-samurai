import { audioSource } from './audio-source.mjs'
import edoPlugins from './art/edo-ui/runtime/merged.mjs'
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [...edoPlugins(), viteSingleFile(), {
    name:'game-audio',enforce:'pre',
    load(id){if(id.endsWith('/src/audio-bank.ts'))return audioSource()},
  }, {
    name: 'offline-notices',
    transformIndexHtml(html) {
      const notices = ['node_modules/three/LICENSE', 'art/preview/OFL.txt', 'src/fonts/OFL.txt']
        .map(file => readFileSync(file, 'utf8').replaceAll('--', '—')).join('\n');
      return html.replace('</body>', '<!--\n' + notices + '\n-->\n</body>');
    },
  }],
  server: {
    host: '127.0.0.1',
    port: 5259,
    strictPort: false,
  },
  build: {
    emptyOutDir: false,
    reportCompressedSize: false,
    chunkSizeWarningLimit: 100000,
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
});
