import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// 對應 GitHub Pages 公開路徑：https://shueh-efa.github.io/resume/
export default defineConfig({
  base: '/resume/',
  plugins: [react(), tailwindcss()],
});
