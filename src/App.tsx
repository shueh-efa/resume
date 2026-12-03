import siteConfigRaw from '../content/site-config.json';
import { MaintenanceBoard } from './components/MaintenanceBoard';
import { ThemeToggle } from './components/ThemeToggle';
import { useTheme } from './hooks/useTheme';
import type { SiteConfig } from './types/siteConfig';

const siteConfig = siteConfigRaw as SiteConfig;

export function App() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex flex-col">
      {/* 頂部極簡導覽列：品牌標記、預留壓灰語系切換鈕、深淺色切換鈕 */}
      <header className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-5 pb-2 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <img
            src="/resume/favicon.svg"
            alt="eFa 筆記標誌"
            className="w-8 h-8 rounded-md select-none"
          />
          <div className="leading-tight">
            <span className="font-mono-note font-semibold text-sm tracking-tight">eFa.notes</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* 依規格書預先擺放中／英切換鈕並設為壓灰（Disabled），預留未來英文版擴充 */}
          <button
            type="button"
            disabled
            title="英文版將於後續里程碑開放"
            aria-label="語系切換（目前僅提供繁體中文版）"
            className="sketch-pill px-2.5 py-1 text-xs font-mono-note opacity-45 cursor-not-allowed select-none"
          >
            繁中 / EN
          </button>

          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>
      </header>

      {/* 依 site-config.json 的 maintenanceMode 一鍵切換維修看板或正式站 */}
      {siteConfig.maintenanceMode ? (
        <MaintenanceBoard config={siteConfig} />
      ) : (
        <main className="mx-auto w-full max-w-3xl px-4 sm:px-6 py-12">
          <section className="sketch-card p-8 text-center space-y-2">
            <h1 className="text-2xl font-bold">{siteConfig.site.ownerNameZh}｜個人履歷網站</h1>
            <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
              正式內容頁面將於里程碑 M3 啟用。
            </p>
          </section>
        </main>
      )}
    </div>
  );
}

export default App;
