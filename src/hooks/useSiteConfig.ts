import { useEffect, useState } from 'react';
import localConfigRaw from '../../content/site-config.json';
import { tenureSummary } from '../data/contentLoader';
import type { RemoteSiteConfigResponse, SiteConfig } from '../types/siteConfig';
import { mergeRemoteSiteConfig } from '../utils/mergeSiteConfig';
import { hydrateSiteConfigWithTenure } from '../utils/tenureCalculator';

const localConfig = hydrateSiteConfigWithTenure(localConfigRaw as SiteConfig, tenureSummary);
const CACHE_KEY = 'resume-remote-site-config-v1';

function readCachedRemote(): RemoteSiteConfigResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as RemoteSiteConfigResponse;
  } catch {
    return null;
  }
}

/**
 * 讀取網站設定：
 * 1. 先載入本地 content/site-config.json（搭配同工作階段快取減少切換閃爍）
 * 2. 若已設定 api.baseUrl，則向 Cloudflare Workers GET /api/site-config 取得最新維修開關與平台連結
 * 3. 若遠端逾時（1.5 秒）或無法連線，靜默維持本地備援設定，確保網站永遠正常開啟
 */
export function useSiteConfig() {
  const [config, setConfig] = useState<SiteConfig>(() => {
    const cached = readCachedRemote();
    return cached ? mergeRemoteSiteConfig(localConfig, cached) : localConfig;
  });

  useEffect(() => {
    const baseUrl = localConfig.api.baseUrl.trim().replace(/\/+$/, '');
    if (!baseUrl) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 1500);

    fetch(`${baseUrl}/api/site-config`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? (res.json() as Promise<RemoteSiteConfigResponse>) : null))
      .then((remote) => {
        if (!remote) return;
        setConfig(mergeRemoteSiteConfig(localConfig, remote));
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(remote));
        } catch {
          // 忽略隱私模式存取限制
        }
      })
      .catch(() => {
        // 遠端無法連線時自動退回本地 site-config.json 備援，不報錯
      })
      .finally(() => {
        window.clearTimeout(timer);
      });

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return config;
}
