import { useCallback, useEffect, useRef } from 'react';
import type { SiteConfig } from '../types/siteConfig';
import {
  isLocalhostHost,
  parseSourceFromSearch,
  ResumeAnalyticsEngine,
} from '../utils/analyticsTracker';

function detectDeviceType(): 'mobile' | 'tablet' | 'desktop' {
  if (typeof window === 'undefined') return 'desktop';
  const width = window.innerWidth;
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

function generateSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * 掛載於 App 的訪客行為追蹤 Hook：
 * - 自動於 localhost 本機預覽停用，防污染正式統計
 * - 監聽 Page Visibility API 與使用者互動事件（滑鼠、滾輪、鍵盤、觸控）
 * - 關頁時透過 navigator.sendBeacon 送出至 Cloudflare Workers POST /api/track
 */
export function useAnalyticsTracker(config: SiteConfig, activePage: string) {
  const engineRef = useRef<ResumeAnalyticsEngine | null>(null);
  const flushedRef = useRef(false);

  const baseUrl = config.api.baseUrl.trim().replace(/\/+$/, '');
  const shouldTrack =
    typeof window !== 'undefined' &&
    config.tracking.enabled &&
    baseUrl.length > 0 &&
    !isLocalhostHost(window.location.hostname);

  useEffect(() => {
    if (!shouldTrack) return;

    const engine = new ResumeAnalyticsEngine({
      sessionId: generateSessionId(),
      sourceFrom: parseSourceFromSearch(window.location.search),
      deviceType: detectDeviceType(),
      initialPage: activePage,
      thresholds: config.tracking,
      nowMs: Date.now(),
    });
    engineRef.current = engine;
    flushedRef.current = false;

    const onActivity = () => engine.recordActivity(Date.now());
    const onVisibility = () => engine.setVisibility(document.hidden, Date.now());

    const flush = () => {
      if (flushedRef.current || !engineRef.current) return;
      flushedRef.current = true;
      const payload = engineRef.current.buildFlushPayload(Date.now());
      const endpoint = `${baseUrl}/api/track`;
      const serialized = JSON.stringify(payload);

      if (typeof navigator.sendBeacon === 'function') {
        const blob = new Blob([serialized], { type: 'text/plain;charset=UTF-8' });
        navigator.sendBeacon(endpoint, blob);
      } else {
        fetch(endpoint, {
          method: 'POST',
          body: serialized,
          keepalive: true,
          headers: { 'Content-Type': 'application/json' },
        }).catch(() => {});
      }
    };

    const onPageHide = () => flush();
    const tickTimer = window.setInterval(() => engine.tick(Date.now()), 1000);

    window.addEventListener('mousemove', onActivity, { passive: true });
    window.addEventListener('scroll', onActivity, { passive: true });
    window.addEventListener('keydown', onActivity, { passive: true });
    window.addEventListener('touchstart', onActivity, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(tickTimer);
      window.removeEventListener('mousemove', onActivity);
      window.removeEventListener('scroll', onActivity);
      window.removeEventListener('keydown', onActivity);
      window.removeEventListener('touchstart', onActivity);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [shouldTrack, baseUrl, config.tracking]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.changePage(activePage, Date.now());
    }
  }, [activePage]);

  const trackExternalLinkClick = useCallback((linkId: string) => {
    engineRef.current?.recordClick('external_link', linkId, Date.now());
  }, []);

  return { trackExternalLinkClick };
}
