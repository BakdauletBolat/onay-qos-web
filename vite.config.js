import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Ленивые маршруты — единственное разделение бандла, которое здесь имеет смысл:
// онбординг, выбор языка и «Я» показываются редко или один раз, и держать их
// в стартовом чанке значит платить за них на каждом запуске.
export default defineConfig({
  plugins: [react()],
  server: { host: true },
  build: {
    target: 'es2022',
    cssCodeSplit: false,
    // Приложение — один экран без «страниц» в смысле SSR; отдельные чанки
    // нужны только там, где их создаёт React.lazy.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-router') || id.includes('node_modules/cookie-es')) return 'router';
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react';
        },
      },
    },
  },
});
