import { ContactForm } from '../components/ContactForm';
import { ExternalArrowIcon, PlatformIcon } from '../components/SketchIcons';
import type { ThemeMode } from '../hooks/useTheme';
import type { SiteConfig } from '../types/siteConfig';

interface ContactPageProps {
  config: SiteConfig;
  theme: ThemeMode;
  onExternalLinkClick: (linkId: string) => void;
}

export function ContactPage({ config, theme, onExternalLinkClick }: ContactPageProps) {
  const enabledLinks = config.externalLinks.filter((item) => item.enabled && item.url.trim().length > 0);

  return (
    <div className="space-y-6">
      <section className="sketch-card sketch-notebook-page sketch-tape p-5 sm:p-7 space-y-4">
        <div className="space-y-1.5">
          <span className="text-sm font-hand font-bold" style={{ color: 'var(--pen-blue)' }}>
            CONTACT &amp; PLATFORMS · 隱私保護直達通道
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            <span className="sketch-underline">聯絡與外部平台連結</span>
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            為保護個人隱私，本網站不公開私人手機號碼與 Email 明碼。歡迎透過以下公開平台與人力銀行檢視檔案，或直接填寫下方站內私下留言（即時推播通知本人）。
          </p>
        </div>

        {enabledLinks.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {enabledLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onExternalLinkClick(link.id)}
                className="sketch-card-interactive p-4 flex items-start justify-between gap-3 group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="p-2 rounded-lg shrink-0"
                    style={{ backgroundColor: 'var(--paper-card-soft)' }}
                  >
                    <PlatformIcon id={link.id} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm truncate">{link.label}</div>
                    <div className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--ink-muted)' }}>
                      {link.description}
                    </div>
                  </div>
                </div>
                <ExternalArrowIcon className="w-4 h-4 shrink-0 mt-0.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </div>
        )}
      </section>

      {/* 沿用 M2 已驗收之私下留言表單（含 Turnstile、限流、熔斷與 Telegram 即時推播） */}
      <ContactForm config={config} theme={theme} />
    </div>
  );
}
