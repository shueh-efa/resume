import { useState } from 'react';
import { LightboxModal, type LightboxImage } from './components/LightboxModal';
import { MaintenanceBoard } from './components/MaintenanceBoard';
import { PrintableResume } from './components/PrintableResume';
import { ThemeToggle } from './components/ThemeToggle';
import { useAnalyticsTracker } from './hooks/useAnalyticsTracker';
import { useRouter } from './hooks/useRouter';
import { useSiteConfig } from './hooks/useSiteConfig';
import { useTheme } from './hooks/useTheme';
import { ContactPage } from './pages/ContactPage';
import { ExperiencePage } from './pages/ExperiencePage';
import { HomePage } from './pages/HomePage';
import { KnowledgePage } from './pages/KnowledgePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { NAV_ROUTES } from './utils/router';

export function App() {
  const { theme, toggleTheme } = useTheme();
  const siteConfig = useSiteConfig();
  const { route, navigate } = useRouter();
  const [lightboxImage, setLightboxImage] = useState<LightboxImage | null>(null);

  // 本機 vite dev 開發模式可直接檢視正式 5 大分頁（打包上線後 import.meta.env.DEV 為 false，完全遵循雲端開關）
  const showMaintenance = siteConfig.maintenanceMode && !import.meta.env.DEV;
  const activePage = showMaintenance ? 'maintenance' : route;

  const {
    trackExternalLinkClick,
    trackFilterClick,
    trackCardOpen,
    trackCardClose,
    trackPrintClick,
  } = useAnalyticsTracker(siteConfig, activePage);

  const handlePrintPdf = () => {
    trackPrintClick();
    window.print();
  };

  return (
    <>
      <div className="min-h-screen flex flex-col no-print">
        {/* 頂部導覽列：品牌標記、5 大分頁（非維修模式）、A4 列印鈕、壓灰語系預留鈕、深淺色切換鈕 */}
        <header
          className="sticky top-0 z-30 border-b-2 backdrop-blur-sm"
          style={{
            borderColor: 'var(--sketch-border)',
            backgroundColor: 'color-mix(in srgb, var(--paper-bg) 90%, transparent)',
          }}
        >
          <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => !showMaintenance && navigate('home')}
              className={`flex items-center gap-2.5 text-left ${showMaintenance ? 'cursor-default' : 'cursor-pointer'}`}
            >
              <img
                src="/resume/favicon.svg"
                alt="eFa 筆記標誌"
                className="w-8 h-8 rounded-md select-none"
              />
              <div className="leading-tight">
                <span className="font-hand font-bold text-lg tracking-wide block leading-none">
                  eFa.notes
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  {siteConfig.site.ownerNameZh} · 手繪履歷筆記
                </span>
              </div>
            </button>

            {/* 5 大獨立分頁導覽按鈕（桌機橫排） */}
            {!showMaintenance && (
              <nav aria-label="主要分頁導覽" className="hidden md:flex items-center gap-1.5">
                {NAV_ROUTES.map((item) => {
                  const isActive = route === item.key;
                  return (
                    <a
                      key={item.key}
                      href={item.path}
                      onClick={(e) => {
                        e.preventDefault();
                        navigate(item.key);
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: isActive ? 'var(--marker-yellow)' : 'transparent',
                        border: isActive ? '1.5px solid var(--sketch-border)' : '1.5px solid transparent',
                      }}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </nav>
            )}

            <div className="flex items-center gap-2">
              {!showMaintenance && (
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  title="列印或另存白底黑字 A4 PDF 履歷"
                  className="sketch-pill px-2.5 py-1 text-xs font-bold cursor-pointer hover:opacity-85"
                  style={{ backgroundColor: 'var(--paper-card)' }}
                >
                  🖨️ 列印 / PDF
                </button>
              )}

              {/* 依規格書預先擺放中／英切換鈕並設為壓灰（Disabled），預留未來英文版擴充 */}
              <button
                type="button"
                disabled
                title="英文版將於後續里程碑開放"
                aria-label="語系切換（目前僅提供繁體中文版）"
                className="sketch-pill px-2.5 py-1 text-xs font-mono-note opacity-45 cursor-not-allowed select-none hidden sm:inline-block"
              >
                繁中 / EN
              </button>

              <ThemeToggle theme={theme} onToggle={toggleTheme} />
            </div>
          </div>

          {/* 手機版 5 大分頁導覽列（獨立橫向膠囊列） */}
          {!showMaintenance && (
            <nav
              aria-label="行動版分頁導覽"
              className="md:hidden mx-auto w-full max-w-5xl px-4 pb-2.5 flex items-center gap-1.5 overflow-x-auto"
            >
              {NAV_ROUTES.map((item) => {
                const isActive = route === item.key;
                return (
                  <a
                    key={item.key}
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.key);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className="sketch-pill px-3 py-1 text-xs font-bold shrink-0"
                    style={{
                      backgroundColor: isActive ? 'var(--marker-yellow)' : 'var(--paper-card)',
                    }}
                  >
                    {item.shortLabel}
                  </a>
                );
              })}
            </nav>
          )}
        </header>

        {/* 依遠端 Cloudflare Workers 或本地備援 site-config.json 一鍵切換維修看板或正式 5 大分頁 */}
        {showMaintenance ? (
          <MaintenanceBoard
            config={siteConfig}
            theme={theme}
            onExternalLinkClick={trackExternalLinkClick}
          />
        ) : (
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-7 sm:py-10">
            {route === 'home' && (
              <HomePage
                config={siteConfig}
                onNavigate={navigate}
                onExternalLinkClick={trackExternalLinkClick}
              />
            )}
            {route === 'projects' && (
              <ProjectsPage
                theme={theme}
                onFilterClick={trackFilterClick}
                onCardOpen={trackCardOpen}
                onCardClose={trackCardClose}
                onExternalLinkClick={trackExternalLinkClick}
                onOpenLightbox={setLightboxImage}
              />
            )}
            {route === 'experience' && (
              <ExperiencePage onExternalLinkClick={trackExternalLinkClick} />
            )}
            {route === 'knowledge' && (
              <KnowledgePage
                onOpenLightbox={setLightboxImage}
                onExternalLinkClick={trackExternalLinkClick}
              />
            )}
            {route === 'contact' && (
              <ContactPage
                config={siteConfig}
                theme={theme}
                onExternalLinkClick={trackExternalLinkClick}
              />
            )}
          </main>
        )}

        {!showMaintenance && (
          <footer className="mx-auto w-full max-w-5xl px-4 sm:px-6 py-6 text-xs flex flex-wrap items-center justify-between gap-2 border-t border-dashed" style={{ borderColor: 'var(--grid-line-major)', color: 'var(--ink-muted)' }}>
            <span>
              © {new Date().getFullYear()} {siteConfig.site.ownerNameZh} ({siteConfig.site.ownerAlias}) · 手繪方格筆記風履歷本體 ({siteConfig.version})
            </span>
            <button
              type="button"
              onClick={() => navigate('contact')}
              className="underline underline-offset-4 cursor-pointer font-semibold"
              style={{ color: 'var(--pen-blue)' }}
            >
              想交流或邀約面試？前往私下留言 →
            </button>
          </footer>
        )}

        <LightboxModal image={lightboxImage} onClose={() => setLightboxImage(null)} />
      </div>

      {/* 僅於 @media print 顯示的乾淨白底黑字 A4 履歷 */}
      <PrintableResume config={siteConfig} />
    </>
  );
}

export default App;
