import { ALLOWED_CATEGORIES, type ContactCategory, type ContactPayload, type Env } from '../types';
import {
  getTaiwanTimestamp,
  hashIpAddress,
  isSafeHttpUrl,
  jsonResponse,
  parsePositiveInt,
  sanitizePlainText,
} from '../utils';

export interface ContactHandlerDeps {
  fetchFn?: typeof fetch;
  now?: () => Date;
}

async function verifyTurnstile(
  token: string,
  secretKey: string,
  remoteIp: string,
  fetchFn: typeof fetch,
): Promise<boolean> {
  if (!token || !secretKey) return false;
  const form = new URLSearchParams();
  form.set('secret', secretKey);
  form.set('response', token);
  if (remoteIp && remoteIp !== 'unknown') {
    form.set('remoteip', remoteIp);
  }

  const res = await fetchFn('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return data.success === true;
}

function escapeTelegramHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * 格式化 Telegram HTML 推播訊息：
 * - 回覆方式強制獨立換行，避免 Telegram 將中文冒號與 Email 誤判為異常 Basic Auth 網址
 * - 若為純 http(s) 網址（如 LinkedIn）直接獨立顯示可點開；其餘（Email／電話／LINE）包 <code> 支援一鍵複製
 */
export function formatTelegramContactMessage(record: {
  createdAtTw: string;
  senderName: string;
  replyContact: string;
  category: ContactCategory;
  messageBody: string;
}): string {
  const escapedReply = escapeTelegramHtml(record.replyContact);
  const replyBlock = isSafeHttpUrl(record.replyContact)
    ? `<b>回覆方式（點擊開啟連結）：</b>\n${escapedReply}`
    : `<b>回覆方式（點擊一鍵複製）：</b>\n<code>${escapedReply}</code>`;

  return [
    '<b>📩 履歷網站收到新私下留言</b>',
    `時間：${escapeTelegramHtml(record.createdAtTw)} (台灣時間)`,
    `分類：${escapeTelegramHtml(record.category)}`,
    `稱呼／單位：${escapeTelegramHtml(record.senderName)}`,
    '',
    replyBlock,
    '---',
    escapeTelegramHtml(record.messageBody),
  ].join('\n');
}

async function sendTelegramNotification(
  env: Env,
  record: {
    createdAtTw: string;
    senderName: string;
    replyContact: string;
    category: ContactCategory;
    messageBody: string;
  },
  fetchFn: typeof fetch,
): Promise<void> {
  const token = env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) return;

  const text = formatTelegramContactMessage(record);

  await fetchFn(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });
}

async function incrementCircuitBreakerCounter(
  db: D1Database,
  yearMonth: string,
  updatedAtTw: string,
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO analytics_monthly_counters (year_month, quick_bounce_count, circuit_breaker_hits, updated_at_tw)
       VALUES (?1, 0, 1, ?2)
       ON CONFLICT(year_month) DO UPDATE SET
         circuit_breaker_hits = circuit_breaker_hits + 1,
         updated_at_tw = excluded.updated_at_tw`,
    )
    .bind(yearMonth, updatedAtTw)
    .run();
}

export async function handlePostContact(
  request: Request,
  env: Env,
  ctx: ExecutionContext | undefined,
  corsHeaders: Record<string, string>,
  deps: ContactHandlerDeps = {},
): Promise<Response> {
  const fetchFn = deps.fetchFn ?? fetch;
  const nowDate = deps.now ? deps.now() : new Date();

  const contentType = request.headers.get('Content-Type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse(
      { ok: false, code: 'INVALID_CONTENT_TYPE', message: '僅支援純文字 JSON 留言格式，不接受附件上傳。' },
      415,
      corsHeaders,
    );
  }

  let body: Partial<ContactPayload>;
  try {
    body = (await request.json()) as Partial<ContactPayload>;
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_JSON', message: '請求格式無法解析。' }, 400, corsHeaders);
  }

  // 第一層防線 A：Honeypot 隱藏誘捕欄位（爬蟲填入即靜默丟棄並回傳成功假象）
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return jsonResponse({ ok: true, message: '留言已送出。' }, 200, corsHeaders);
  }

  // 嚴格檢查四欄位純文字內容與長度上限
  const senderName = sanitizePlainText(body.senderName, 60);
  const replyContact = sanitizePlainText(body.replyContact, 120);
  const rawCategory = sanitizePlainText(body.category, 40);
  const rawMessageBody = typeof body.messageBody === 'string' ? body.messageBody.trim() : '';
  const turnstileToken = typeof body.turnstileToken === 'string' ? body.turnstileToken.trim() : '';

  if (!senderName) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: '請填寫稱呼或公司單位。' }, 400, corsHeaders);
  }
  if (!replyContact) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: '請填寫希望我如何回覆您的聯絡方式。' }, 400, corsHeaders);
  }
  if (!ALLOWED_CATEGORIES.includes(rawCategory as ContactCategory)) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: '請選擇有效的主旨分類。' }, 400, corsHeaders);
  }
  if (rawMessageBody.length === 0) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: '請填寫留言內容。' }, 400, corsHeaders);
  }
  if (rawMessageBody.length > 1000) {
    return jsonResponse({ ok: false, code: 'MESSAGE_TOO_LONG', message: '留言內容不可超過 1,000 字。' }, 400, corsHeaders);
  }
  const messageBody = sanitizePlainText(rawMessageBody, 1000);
  if (!messageBody) {
    return jsonResponse({ ok: false, code: 'VALIDATION_ERROR', message: '留言內容不可全為無效標籤。' }, 400, corsHeaders);
  }

  // 第一層防線 B：Cloudflare Turnstile 無感防機器人驗證
  const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
  const turnstileSecret = env.TURNSTILE_SECRET_KEY?.trim() || '';
  const turnstileOk = await verifyTurnstile(turnstileToken, turnstileSecret, clientIp, fetchFn);
  if (!turnstileOk) {
    return jsonResponse(
      { ok: false, code: 'TURNSTILE_FAILED', message: '防機器人驗證未通過，請重新勾選驗證後再送出。' },
      403,
      corsHeaders,
    );
  }

  const ts = getTaiwanTimestamp(nowDate);
  const dailyLimit = parsePositiveInt(env.DAILY_MESSAGE_LIMIT, 30);
  const rateLimit10m = parsePositiveInt(env.RATE_LIMIT_10M_MAX, 1);
  const rateLimit24h = parsePositiveInt(env.RATE_LIMIT_24H_MAX, 3);

  // 第三層防線：全站每日總量熔斷檢查（達上限立即暫停寫入並累加熔斷計數）
  const dailyRow = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM contact_messages WHERE created_date_tw = ?1',
  )
    .bind(ts.createdDateTw)
    .first<{ cnt: number }>();

  if ((dailyRow?.cnt ?? 0) >= dailyLimit) {
    await incrementCircuitBreakerCounter(env.DB, ts.yearMonth, ts.createdAtTw);
    return jsonResponse(
      {
        ok: false,
        code: 'CIRCUIT_BREAKER_OPEN',
        message: '今日站內留言已達安全上限，請改由上方公開平台聯繫我，感謝您的體諒！',
      },
      503,
      corsHeaders,
    );
  }

  // 第二層防線：同 IP 加密雜湊頻率限制（10 分鐘限 1 則、24 小時限 3 則）
  const ipHash = await hashIpAddress(clientIp, env.IP_HASH_SALT || 'default-resume-salt');
  const since10m = ts.epochSec - 600;
  const since24h = ts.epochSec - 86400;

  const recent10m = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM contact_messages WHERE ip_hash = ?1 AND created_at_epoch >= ?2',
  )
    .bind(ipHash, since10m)
    .first<{ cnt: number }>();

  if ((recent10m?.cnt ?? 0) >= rateLimit10m) {
    return jsonResponse(
      { ok: false, code: 'RATE_LIMITED_10M', message: '您剛送出過留言，請稍候 10 分鐘後再試，或透過上方平台聯繫。' },
      429,
      corsHeaders,
    );
  }

  const recent24h = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM contact_messages WHERE ip_hash = ?1 AND created_at_epoch >= ?2',
  )
    .bind(ipHash, since24h)
    .first<{ cnt: number }>();

  if ((recent24h?.cnt ?? 0) >= rateLimit24h) {
    return jsonResponse(
      { ok: false, code: 'RATE_LIMITED_24H', message: '24 小時內留言次數已達上限，請改透過上方平台聯繫。' },
      429,
      corsHeaders,
    );
  }

  // 寫入 D1 資料庫
  await env.DB.prepare(
    `INSERT INTO contact_messages (
       created_at_tw, created_date_tw, created_at_epoch, year_month,
       sender_name, reply_contact, category, message_body, ip_hash, status
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'unread')`,
  )
    .bind(
      ts.createdAtTw,
      ts.createdDateTw,
      ts.epochSec,
      ts.yearMonth,
      senderName,
      replyContact,
      rawCategory,
      messageBody,
      ipHash,
    )
    .run();

  // 非同步推播 Telegram（不因推播延遲或異常影響已存檔的留言回應）
  const notifyTask = sendTelegramNotification(
    env,
    {
      createdAtTw: ts.createdAtTw,
      senderName,
      replyContact,
      category: rawCategory as ContactCategory,
      messageBody,
    },
    fetchFn,
  ).catch(() => {
    // 靜默吞掉推播例外，避免影響主流程
  });

  if (ctx) {
    ctx.waitUntil(notifyTask);
  } else {
    await notifyTask;
  }

  return jsonResponse(
    {
      ok: true,
      message: '已收到您的留言，我會盡快透過您留下的方式回覆您！',
      createdAtTw: ts.createdAtTw,
    },
    200,
    corsHeaders,
  );
}
