import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import type { SiteConfig } from '../types/siteConfig';

const CATEGORIES = [
  '職缺／面試邀約',
  '技術／專案交流',
  '顧問／合作洽談',
  '其他',
] as const;

type ContactCategory = (typeof CATEGORIES)[number];

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      theme?: 'light' | 'dark' | 'auto';
      callback: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

interface ContactFormProps {
  config: SiteConfig;
  theme: ThemeMode;
}

type SubmitStatus =
  | { state: 'idle' }
  | { state: 'submitting' }
  | { state: 'success'; message: string }
  | { state: 'error'; message: string; isCircuitBreaker?: boolean };

const TURNSTILE_SCRIPT_ID = 'cf-turnstile-script';

export function ContactForm({ config, theme }: ContactFormProps) {
  const apiBaseUrl = config.api.baseUrl.trim().replace(/\/+$/, '');
  const siteKey = config.api.turnstileSiteKey.trim();
  const isBackendReady = apiBaseUrl.length > 0 && siteKey.length > 0;

  const [senderName, setSenderName] = useState('');
  const [replyContact, setReplyContact] = useState('');
  const [category, setCategory] = useState<ContactCategory>(CATEGORIES[0]);
  const [messageBody, setMessageBody] = useState('');
  const [websiteHoneypot, setWebsiteHoneypot] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [status, setStatus] = useState<SubmitStatus>({ state: 'idle' });

  const turnstileContainerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isBackendReady || !turnstileContainerRef.current) return;

    let cancelled = false;

    const renderWidget = () => {
      if (cancelled || !window.turnstile || !turnstileContainerRef.current) return;
      if (widgetIdRef.current) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // 忽略已卸載元件
        }
        widgetIdRef.current = null;
      }

      widgetIdRef.current = window.turnstile.render(turnstileContainerRef.current, {
        sitekey: siteKey,
        theme,
        callback: (token: string) => setTurnstileToken(token),
        'expired-callback': () => setTurnstileToken(''),
        'error-callback': () => setTurnstileToken(''),
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      let script = document.getElementById(TURNSTILE_SCRIPT_ID) as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = TURNSTILE_SCRIPT_ID;
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', renderWidget);
      return () => {
        cancelled = true;
        script?.removeEventListener('load', renderWidget);
      };
    }

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // 忽略卸載例外
        }
        widgetIdRef.current = null;
      }
    };
  }, [isBackendReady, siteKey, theme]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!isBackendReady || status.state === 'submitting') return;

    if (!turnstileToken) {
      setStatus({ state: 'error', message: '請先完成下方的防機器人驗證再送出。' });
      return;
    }

    setStatus({ state: 'submitting' });

    try {
      const response = await fetch(`${apiBaseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          replyContact,
          category,
          messageBody,
          turnstileToken,
          website: websiteHoneypot,
        }),
      });

      const data = (await response.json()) as { ok?: boolean; code?: string; message?: string };

      if (response.ok && data.ok) {
        setStatus({
          state: 'success',
          message: data.message || '已收到您的留言，我會盡快透過您留下的方式回覆！',
        });
        setSenderName('');
        setReplyContact('');
        setMessageBody('');
        setTurnstileToken('');
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
        }
      } else {
        setStatus({
          state: 'error',
          message: data.message || '送出失敗，請稍後再試或改用上方公開平台聯繫。',
          isCircuitBreaker: data.code === 'CIRCUIT_BREAKER_OPEN',
        });
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
          setTurnstileToken('');
        }
      }
    } catch {
      setStatus({
        state: 'error',
        message: '目前無法連線至雲端留言服務，請稍後再試或改透過上方公開平台聯繫。',
      });
    }
  };

  const inputBaseClass =
    'w-full rounded-lg border-[1.75px] px-3 py-2 text-sm outline-none transition-colors focus:ring-2';

  return (
    <section className="sketch-card p-6 sm:p-8 mt-6">
      <div className="space-y-1.5 mb-5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <span style={{ color: 'var(--pen-blue)' }}>✉</span>
            <span>私下留言給我</span>
          </h2>
          <span className="font-mono-note text-[11px]" style={{ color: 'var(--ink-muted)' }}>
            純文字・即時推播・不公開您的聯絡方式
          </span>
        </div>
        <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-secondary)' }}>
          歡迎職缺邀約、技術交流或合作洽談；為保護雙方隱私，本表單僅收純文字（不支援附件），留言將直接通知本人。
        </p>
      </div>

      {!isBackendReady ? (
        <div
          className="rounded-xl border-[1.5px] border-dashed px-4 py-4 text-xs sm:text-sm space-y-1"
          style={{
            borderColor: 'var(--sketch-border)',
            backgroundColor: 'var(--paper-card-soft)',
            color: 'var(--ink-secondary)',
          }}
        >
          <p className="font-bold" style={{ color: 'var(--ink-primary)' }}>
            雲端私下留言服務串接準備中
          </p>
          <p>
            後端 Cloudflare Workers 與防機器人驗證尚未掛載正式金鑰；完成部署後此表單將立即開放，目前請先透過上方公開平台與我聯繫。
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Honeypot 隱藏誘捕欄位（防機器人自動填表） */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={websiteHoneypot}
              onChange={(e) => setWebsiteHoneypot(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="contact-sender" className="block text-xs font-bold">
                稱呼／公司單位 <span style={{ color: 'var(--pen-red)' }}>*</span>
              </label>
              <input
                id="contact-sender"
                type="text"
                required
                maxLength={60}
                placeholder="例：王小明 / XX 科技招募團隊"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                className={inputBaseClass}
                style={{
                  borderColor: 'var(--sketch-border)',
                  backgroundColor: 'var(--paper-bg)',
                  color: 'var(--ink-primary)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="contact-reply" className="block text-xs font-bold">
                希望我如何回覆你 <span style={{ color: 'var(--pen-red)' }}>*</span>
              </label>
              <input
                id="contact-reply"
                type="text"
                required
                maxLength={120}
                placeholder="例：Email、LinkedIn、LINE ID 或電話"
                value={replyContact}
                onChange={(e) => setReplyContact(e.target.value)}
                className={inputBaseClass}
                style={{
                  borderColor: 'var(--sketch-border)',
                  backgroundColor: 'var(--paper-bg)',
                  color: 'var(--ink-primary)',
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-bold">
              主旨分類 <span style={{ color: 'var(--pen-red)' }}>*</span>
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((item) => {
                const active = category === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className="sketch-pill px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--marker-yellow)' : 'var(--paper-bg)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="contact-message" className="block text-xs font-bold">
                留言內容（純文字） <span style={{ color: 'var(--pen-red)' }}>*</span>
              </label>
              <span className="font-mono-note text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                {messageBody.length} / 1000
              </span>
            </div>
            <textarea
              id="contact-message"
              required
              rows={4}
              maxLength={1000}
              placeholder="請簡述職缺方向、交流主題或想了解的專案細節..."
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              className={`${inputBaseClass} resize-y`}
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-bg)',
                color: 'var(--ink-primary)',
              }}
            />
          </div>

          {/* Cloudflare Turnstile 驗證容器 */}
          <div ref={turnstileContainerRef} className="min-h-[65px]" />

          {status.state === 'success' && (
            <div
              className="rounded-lg border-[1.5px] px-3.5 py-2.5 text-xs sm:text-sm font-medium"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--marker-green)',
              }}
            >
              ✓ {status.message}
            </div>
          )}

          {status.state === 'error' && (
            <div
              className="rounded-lg border-[1.5px] px-3.5 py-2.5 text-xs sm:text-sm font-medium"
              style={{
                borderColor: 'var(--pen-red)',
                backgroundColor: 'var(--paper-card-soft)',
                color: 'var(--pen-red)',
              }}
            >
              {status.message}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
            <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              內建防洗版頻率限制與每日安全上限保護
            </span>
            <button
              type="submit"
              disabled={status.state === 'submitting'}
              className="sketch-card-interactive px-5 py-2 text-sm font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                backgroundColor: 'var(--marker-yellow)',
                color: 'var(--ink-primary)',
              }}
            >
              {status.state === 'submitting' ? '送出中...' : '送出私下留言'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
