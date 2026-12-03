import type { RemoteSiteConfigResponse, SiteConfig } from '../types/siteConfig';

/**
 * 將 Cloudflare Workers 回傳的動態設定合併至本地備援 site-config.json：
 * - maintenanceMode 僅在遠端為 boolean 時覆蓋，null 則保留本地值
 * - externalLinks 依 id 覆蓋 url 與 enabled，保留本地中文 label 與說明
 */
export function mergeRemoteSiteConfig(
  localConfig: SiteConfig,
  remote: Partial<RemoteSiteConfigResponse> | null | undefined,
): SiteConfig {
  if (!remote || typeof remote !== 'object') {
    return localConfig;
  }

  const nextMaintenance =
    typeof remote.maintenanceMode === 'boolean' ? remote.maintenanceMode : localConfig.maintenanceMode;

  const overrideMap = new Map<string, { url: string; enabled: boolean }>();
  if (Array.isArray(remote.links)) {
    for (const item of remote.links) {
      if (item && typeof item.id === 'string' && typeof item.enabled === 'boolean') {
        overrideMap.set(item.id, {
          url: typeof item.url === 'string' ? item.url : '',
          enabled: item.enabled,
        });
      }
    }
  }

  const nextLinks = localConfig.externalLinks.map((link) => {
    const override = overrideMap.get(link.id);
    if (!override) return link;
    return {
      ...link,
      url: override.url,
      enabled: override.enabled,
    };
  });

  return {
    ...localConfig,
    maintenanceMode: nextMaintenance,
    externalLinks: nextLinks,
  };
}
