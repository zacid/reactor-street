import { defineConfig } from 'vite';
export default defineConfig({ base: './', server: { watch: { ignored: ['**/shots/**', '**/dist/**', '**/tools/**'] } }, build: { target: 'esnext', chunkSizeWarningLimit: 2000 } });
