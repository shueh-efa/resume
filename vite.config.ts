import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/**
 * GitHub Pages 多分頁靜態入口產生器：
 * 建置完成後將 dist/index.html 複製到各分頁子目錄與 404.html，
 * 讓訪客直接開啟或重整 /resume/projects 等分享網址時皆回傳 200 OK。
 */
function githubPagesMultiRoutePlugin(): Plugin {
  const routes = ['projects', 'experience', 'knowledge', 'contact'];
  return {
    name: 'github-pages-multi-route',
    closeBundle() {
      const distDir = path.resolve(rootDir, 'dist');
      const indexHtml = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexHtml)) return;

      for (const route of routes) {
        const targetDir = path.join(distDir, route);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.copyFileSync(indexHtml, path.join(targetDir, 'index.html'));
      }
      fs.copyFileSync(indexHtml, path.join(distDir, '404.html'));
    },
  };
}

// 對應 GitHub Pages 公開路徑：https://shueh-efa.github.io/resume/
export default defineConfig({
  base: '/resume/',
  plugins: [react(), tailwindcss(), githubPagesMultiRoutePlugin()],
});
