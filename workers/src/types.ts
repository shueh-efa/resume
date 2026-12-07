export interface Env {
  DB: D1Database;

  // --- 動態公開設定（於 Cloudflare Dashboard 設定，keep_vars = true 防覆蓋） ---
  MAINTENANCE_MODE?: string;
  LINK_104_URL?: string;
  LINK_CAKERESUME_URL?: string;
  LINK_LINKEDIN_URL?: string;
  LINK_GITHUB_URL?: string;
  LINK_YOUTUBE_URL?: string;
  LINK_FACEBOOK_URL?: string;

  // --- CORS 與防爆參數（免推 Git，後台秒改） ---
  ALLOWED_ORIGIN?: string;
  RATE_LIMIT_10M_MAX?: string;
  RATE_LIMIT_24H_MAX?: string;
  DAILY_MESSAGE_LIMIT?: string;

  // --- 加密機密變數（Encrypted Secrets） ---
  IP_HASH_SALT?: string;
  TURNSTILE_SECRET_KEY?: string;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHAT_ID?: string;
}

export const ALLOWED_CATEGORIES = [
  '職缺／面試邀約',
  '技術／專案交流',
  '顧問／合作洽談',
  '其他',
] as const;

export type ContactCategory = (typeof ALLOWED_CATEGORIES)[number];

export interface RemoteLinkOverride {
  id: '104' | 'cakeresume' | 'linkedin' | 'github' | 'youtube' | 'facebook';
  url: string;
  enabled: boolean;
}

export interface RemoteSiteConfigResponse {
  maintenanceMode: boolean | null;
  links: RemoteLinkOverride[];
  source: 'cloudflare-worker';
}

export interface ContactPayload {
  senderName: string;
  replyContact: string;
  category: string;
  messageBody: string;
  turnstileToken: string;
  /** Honeypot 誘捕欄位：真人看不到也不會填，爬蟲填入即靜默丟棄 */
  website?: string;
}

export interface TrackQuickBouncePayload {
  type: 'quick_bounce';
  sessionId?: string;
}

export interface TrackInteractionItem {
  kind: 'external_link' | 'project_expand' | 'project_tech_expand' | 'filter_click' | 'pdf_print';
  targetId: string;
  count: number;
  activeSec: number;
}

export interface TrackSessionPayload {
  type: 'session';
  sessionId: string;
  sourceFrom?: string;
  deviceType?: 'mobile' | 'tablet' | 'desktop';
  totalActiveSec: number;
  pageDurations: Record<string, number>;
  interactions: TrackInteractionItem[];
}

export type TrackPayload = TrackQuickBouncePayload | TrackSessionPayload;
