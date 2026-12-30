import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { port: 5173 },
  // Pages are lazy-loaded; pre-bundle their deps so dev never hits "Outdated Optimize Dep" mid-session.
  optimizeDeps: { include: ['react-hook-form', 'zod', 'motion/react', 'radix-ui', 'sonner', 'lucide-react', 'recharts', 'jspdf'] },
  test: { environment: 'jsdom', globals: false },
});
