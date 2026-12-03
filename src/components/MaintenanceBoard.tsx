import type { ThemeMode } from '../hooks/useTheme';
import type { SiteConfig } from '../types/siteConfig';
import { ContactForm } from './ContactForm';
import { ExternalArrowIcon, PlatformIcon, SketchNotebookIllustration } from './SketchIcons';

interface MaintenanceBoardProps {
  config: SiteConfig;
  theme: ThemeMode;
  onExternalLinkClick: (linkId: string) => void;
}

export function MaintenanceBoard({ config, theme, onExternalLinkClick }: MaintenanceBoardProps) {
  const activeLinks = config.externalLinks.filter((item) => item.enabled && item.url.trim().length > 0);

  return (
    <main className="mx-auto w-full max-w-3xl px-4 sm:px-6 pt-6 pb-14">
      {/* 主施工告示卡片 */}
      <section className="sketch-card p-6 sm:p-9">
        <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-6">
          <div className="space-y-3 flex-1">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide">
              <span className="marker-yellow">{config.maintenance.badge}</span>
              <span className="font-mono-note text-[11px] opacity-70">{config.version}</span>
            </div>

            <div className="space-y-1">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                {config.site.ownerNameZh}{' '}
                <span className="text-lg sm:text-xl font-semibold opacity-75">
                  {config.site.ownerNameEn} ({config.site.ownerAlias})
                </span>
              </h1>
              <p className="text-base sm:text-lg font-bold pt-1">
                <span className="marker-green">{config.site.headline}</span>
              </p>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {config.site.subHeadline}
            </p>
          </div>

          <div className="shrink-0 self-start sm:self-center">
            <SketchNotebookIllustration className="w-28 h-24 sm:w-32 sm:h-28" />
          </div>
        </div>

        {/* 手繪虛線分隔線 */}
        <hr className="my-6 border-0 border-t-2 border-dashed opacity-25" style={{ borderColor: 'var(--sketch-border)' }} />

        {/* 維護說明 */}
        <div className="space-y-2.5">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span style={{ color: 'var(--pen-blue)' }}>#</span>
            <span>{config.maintenance.title}</span>
          </h2>
          <p className="text-sm sm:text-[15px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {config.maintenance.description}
          </p>
        </div>

        {/* 外部公開平台直達按鈕區 */}
        <div className="mt-7">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-bold uppercase tracking-wider font-mono-note" style={{ color: 'var(--ink-muted)' }}>
              公開平台與技術頻道
            </h3>
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              點擊另開分頁瀏覽
            </span>
          </div>

          {activeLinks.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {activeLinks.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onExternalLinkClick(link.id)}
                  className="sketch-card-interactive group flex items-center justify-between gap-3 px-4 py-3.5 no-underline"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-[1.5px]"
                      style={{
                        borderColor: 'var(--sketch-border)',
                        backgroundColor: 'var(--paper-card-soft)',
                      }}
                    >
                      <PlatformIcon id={link.id} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-bold text-sm sm:text-[15px] truncate">{link.label}</div>
                      <div className="text-xs truncate" style={{ color: 'var(--ink-muted)' }}>
                        {link.description}
                      </div>
                    </div>
                  </div>
                  <ExternalArrowIcon className="w-4 h-4 shrink-0 opacity-65 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
              外部平台連結整理中，敬請稍候。
            </p>
          )}
        </div>

        {/* 下一階段上線預告便條 */}
        <div
          className="mt-7 rounded-xl border-[1.5px] border-dashed px-4 py-3.5 text-xs sm:text-sm space-y-2"
          style={{
            borderColor: 'var(--sketch-border)',
            backgroundColor: 'var(--paper-card-soft)',
          }}
        >
          <div className="font-bold flex items-center gap-1.5">
            <span style={{ color: 'var(--pen-red)' }}>★</span>
            <span>網站迭代進度筆記</span>
          </div>
          <ul className="space-y-1 pl-1" style={{ color: 'var(--ink-secondary)' }}>
            <li className="flex items-start gap-2">
              <span className="font-mono-note font-bold" style={{ color: 'var(--pen-blue)' }}>
                [✓]
              </span>
              <span>v0.1｜手繪方格筆記雙色框架與公開平台導流看板上線</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono-note font-bold" style={{ color: 'var(--pen-blue)' }}>
                [✓]
              </span>
              <span>v0.2｜雲端免推 Git 秒切換設定、站內私下留言板與防閒置追蹤掛載</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="font-mono-note opacity-65">[ ]</span>
              <span>v1.0｜{config.maintenance.nextMilestoneHint}</span>
            </li>
          </ul>
        </div>
      </section>

      {/* 維護期間保留開放：外部私下留言表單 */}
      <ContactForm config={config} theme={theme} />

      {/* 極簡頁尾 */}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-2 px-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
        <span>
          © {new Date().getFullYear()} {config.site.ownerNameZh} ({config.site.ownerAlias})
        </span>
        <span className="font-mono-note">Last updated: {config.maintenance.updatedAt}</span>
      </footer>
    </main>
  );
}
