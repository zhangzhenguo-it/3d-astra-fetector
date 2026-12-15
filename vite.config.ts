import {defineConfig} from 'vite'
import {scoreFile} from './scripts/assets/earthlight.mjs'
scoreFile()
export default defineConfig({
  base:'./',
  optimizeDeps:{ entries:['index.html'] },
  server:{watch:{ignored:['**/.work/**','**/Astra.html']}},
  build:{target:'es2022', assetsInlineLimit:0, chunkSizeWarningLimit:950}
})
