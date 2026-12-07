import type { Env, RemoteLinkOverride, RemoteSiteConfigResponse } from '../types';
import { isSafeHttpUrl, jsonResponse } from '../utils';

const LINK_ENV_MAP: Array<{ id: RemoteLinkOverride['id']; envKey: keyof Env }> = [
  { id: '104', envKey: 'LINK_104_URL' },
  { id: 'cakeresume', envKey: 'LINK_CAKERESUME_URL' },
  { id: 'linkedin', envKey: 'LINK_LINKEDIN_URL' },
  { id: 'github', envKey: 'LINK_GITHUB_URL' },
  { id: 'youtube', envKey: 'LINK_YOUTUBE_URL' },
  { id: 'facebook', envKey: 'LINK_FACEBOOK_URL' },
];

/**
 * 解析 Workers 環境變數為公開網站動態設定：
 * - MAINTENANCE_MODE："true" / "false"（未設定時回傳 null，由前端保留本地預設）
 * - LINK_*_URL：填合法 http(s) 網址即自動 enabled: true；留空即 enabled: false
 */
export function resolveRemoteSiteConfig(env: Env): RemoteSiteConfigResponse {
  const rawMaintenance = env.MAINTENANCE_MODE?.trim().toLowerCase();
  let maintenanceMode: boolean | null = null;
  if (rawMaintenance === 'true') maintenanceMode = true;
  if (rawMaintenance === 'false') maintenanceMode = false;

  const links: RemoteLinkOverride[] = [];
  for (const item of LINK_ENV_MAP) {
    const rawVal = env[item.envKey];
    // 若後台完全未建立該變數（undefined），不覆蓋前端本地備援；
    // 若已建立變數但留空字串（""），明確代表「隱藏該平台」
    if (typeof rawVal !== 'string') continue;
    const trimmed = rawVal.trim();
    if (isSafeHttpUrl(trimmed)) {
      links.push({ id: item.id, url: trimmed, enabled: true });
    } else {
      links.push({ id: item.id, url: '', enabled: false });
    }
  }

  return {
    maintenanceMode,
    links,
    source: 'cloudflare-worker',
  };
}

export function handleGetSiteConfig(env: Env, corsHeaders: Record<string, string>): Response {
  const payload = resolveRemoteSiteConfig(env);
  return jsonResponse(payload, 200, corsHeaders, {
    'Cache-Control': 'public, max-age=30',
  });
}
