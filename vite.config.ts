import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';

export default defineConfig({
  plugins: [viteSingleFile(), {
    name: 'offline-notices',
    transformIndexHtml(html) {
      const notices = ['node_modules/three/LICENSE', 'art/preview/OFL.txt']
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
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
});
