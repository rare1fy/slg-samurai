import { audioSource } from './audio-source.mjs'
import edoPlugins from './art/edo-ui/runtime/merged.mjs'
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync } from 'node:fs';
import earlyLoading from './tools/early-loading.mjs'
import {mobileAssets,shareEmbeddedAssets} from './tools/game-assets.mjs'

export default defineConfig(({mode})=>{
 const mobile=mode==='mobile'
 return {
  base:mobile?'./':'/',
  plugins: [...edoPlugins({mobile}), mobile?mobileAssets():[shareEmbeddedAssets(),viteSingleFile()], earlyLoading(), {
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
    outDir:mobile?'dist/mobile':'dist',
    emptyOutDir:mobile,
    // Relative links must work from both CSS and JS under any hosting prefix.
    rollupOptions:mobile?{output:{
      entryFileNames:'[name]-[hash].js',chunkFileNames:'[name]-[hash].js',
      assetFileNames:'[name]-[hash][extname]'
    }}:{},
    reportCompressedSize: false,
    chunkSizeWarningLimit: 100000,
    target: 'es2020',
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
 }
})
