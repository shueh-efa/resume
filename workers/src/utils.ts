export interface TaiwanTimestamp {
  /** YYYY-MM-DD HH:mm:ss（台灣時間 UTC+8） */
  createdAtTw: string;
  /** YYYY-MM-DD（台灣日期） */
  createdDateTw: string;
  /** YYYY-MM（年月標籤） */
  yearMonth: string;
  /** Unix Epoch 秒數 */
  epochSec: number;
}

/** 產生精確到秒的台灣時間（UTC+8），不依賴執行環境時區 */
export function getTaiwanTimestamp(now: Date = new Date()): TaiwanTimestamp {
  const epochSec = Math.floor(now.getTime() / 1000);
  const twMs = now.getTime() + 8 * 60 * 60 * 1000;
  const twDate = new Date(twMs);

  const yyyy = twDate.getUTCFullYear();
  const mm = String(twDate.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(twDate.getUTCDate()).padStart(2, '0');
  const hh = String(twDate.getUTCHours()).padStart(2, '0');
  const min = String(twDate.getUTCMinutes()).padStart(2, '0');
  const ss = String(twDate.getUTCSeconds()).padStart(2, '0');

  return {
    createdAtTw: `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`,
    createdDateTw: `${yyyy}-${mm}-${dd}`,
    yearMonth: `${yyyy}-${mm}`,
    epochSec,
  };
}

/** 清除 HTML 標籤與危險控制字元，並修剪空白與限制長度 */
export function sanitizePlainText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

/** 檢查網址是否為合法的 http / https 網址 */
export function isSafeHttpUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** 解析正整數環境變數，無效時退回安全預設值 */
export function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const n = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** 使用 SHA-256 加鹽雜湊 IP 位址，不儲存明碼 IP */
export async function hashIpAddress(ip: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** 建置 CORS 回應標頭（允許正式站網域與本機 localhost 開發測試） */
export function buildCorsHeaders(requestOrigin: string | null, allowedOriginEnv?: string): Record<string, string> {
  const configuredOrigin = (allowedOriginEnv || 'https://shueh-efa.github.io').trim();
  let allowOrigin = configuredOrigin;

  if (requestOrigin) {
    const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(requestOrigin);
    if (requestOrigin === configuredOrigin || isLocalhost) {
      allowOrigin = requestOrigin;
    }
  }

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

export function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: Record<string, string>,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}
