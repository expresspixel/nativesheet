import { defineConfig } from 'vite'

// One self-contained bundle for <script> tags / CDNs: dist/nativesheet.umd.js (window.NativeSheet)
// and dist/nativesheet.js (ES module).
export default defineConfig({
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: { entry: 'src/index.js', name: 'NativeSheet', formats: ['es', 'umd'], fileName: (f) => (f === 'es' ? 'nativesheet.js' : 'nativesheet.umd.js') },
    target: 'es2020',
    sourcemap: false,
  },
})
