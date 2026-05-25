import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import vueDevTools from 'vite-plugin-vue-devtools';
import prefetch from 'vite-plugin-prefetch';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(), 
    vueJsx(), 
    vueDevTools(), 
    (typeof prefetch === 'function' ? prefetch : (prefetch as any).default)([])
  ],
  build: {
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('apexcharts')) return 'vendor-charts';
            if (id.includes('ckeditor')) return 'vendor-editor';
            if (id.includes('@fortawesome')) return 'vendor-icons';
            if (id.includes('primevue')) return 'vendor-primevue';
            if (id.includes('flowbite')) return 'vendor-flowbite';
            // return 'vendor'; // Semua node_modules lainnya masuk ke vendor.js
          }
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@modules': fileURLToPath(new URL('./src/modules', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0', // Agar bisa diakses dari luar container
    port: 5173, // Port default Vite dev server
    watch: {
      usePolling: true, // Penting agar perubahan file terdeteksi dalam Docker
      interval: 1000, // Biar pollingnya gak seberat itu
      ignored: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
    },
    allowedHosts: true,
  },
});
