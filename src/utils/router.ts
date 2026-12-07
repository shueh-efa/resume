import type { RouteKey } from '../types/content';

export const BASE_PATH = '/resume';

export const NAV_ROUTES: Array<{ key: RouteKey; label: string; shortLabel: string; path: string }> = [
  { key: 'home', label: '首頁總覽', shortLabel: '首頁', path: `${BASE_PATH}/` },
  { key: 'projects', label: '專案實戰庫', shortLabel: '專案', path: `${BASE_PATH}/projects` },
  { key: 'experience', label: '經歷與領導力', shortLabel: '經歷', path: `${BASE_PATH}/experience` },
  { key: 'knowledge', label: '知識圖解與筆記', shortLabel: '筆記', path: `${BASE_PATH}/knowledge` },
  { key: 'contact', label: '聯絡與平台', shortLabel: '聯絡', path: `${BASE_PATH}/contact` },
];

/** 將瀏覽器 pathname 解析為對應的 5 大分頁鍵值（容錯結尾斜線與根目錄開發預覽） */
export function parseRouteFromPathname(pathname: string): RouteKey {
  const normalized = pathname.trim().replace(/\/+$/, '') || '/';
  const withoutBase = normalized.startsWith(BASE_PATH)
    ? normalized.slice(BASE_PATH.length) || '/'
    : normalized;
  const segment = withoutBase.replace(/^\/+/, '').split('/')[0]?.toLowerCase() ?? '';

  switch (segment) {
    case 'projects':
      return 'projects';
    case 'experience':
      return 'experience';
    case 'knowledge':
      return 'knowledge';
    case 'contact':
      return 'contact';
    default:
      return 'home';
  }
}

/** 組合包含 /resume 前綴與現有查詢參數（如 ?from=104）之分頁網址 */
export function buildRouteUrl(route: RouteKey, currentSearch = '', hash = ''): string {
  const path = route === 'home' ? `${BASE_PATH}/` : `${BASE_PATH}/${route}`;
  const cleanHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';
  return `${path}${currentSearch}${cleanHash}`;
}
