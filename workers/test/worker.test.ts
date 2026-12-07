import { describe, expect, it, vi } from 'vitest';
import { formatTelegramContactMessage, handlePostContact } from '../src/handlers/contact';
import { resolveRemoteSiteConfig } from '../src/handlers/siteConfig';
import { handlePostTrack } from '../src/handlers/track';
import type { Env } from '../src/types';

/** 輕量記憶體 D1 模擬器，完整覆蓋三張表的新增與條件計數查詢 */
function createMockD1() {
  const sessions: Array<Record<string, unknown>> = [];
  const messages: Array<{
    created_date_tw: string;
    created_at_epoch: number;
    ip_hash: string;
    sender_name: string;
    message_body: string;
  }> = [];
  const counters = new Map<string, { quick_bounce_count: number; circuit_breaker_hits: number }>();

  const db = {
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            async first<T>() {
              if (sql.includes('FROM contact_messages WHERE created_date_tw = ?1')) {
                const date = String(args[0]);
                const cnt = messages.filter((m) => m.created_date_tw === date).length;
                return { cnt } as T;
              }
              if (sql.includes('FROM contact_messages WHERE ip_hash = ?1 AND created_at_epoch >= ?2')) {
                const ipHash = String(args[0]);
                const since = Number(args[1]);
                const cnt = messages.filter((m) => m.ip_hash === ipHash && m.created_at_epoch >= since).length;
                return { cnt } as T;
              }
              return null;
            },
            async run() {
              if (sql.includes('INSERT INTO contact_messages')) {
                messages.push({
                  created_date_tw: String(args[1]),
                  created_at_epoch: Number(args[2]),
                  sender_name: String(args[4]),
                  message_body: String(args[7]),
                  ip_hash: String(args[8]),
                });
              } else if (sql.includes('circuit_breaker_hits = circuit_breaker_hits + 1')) {
                const ym = String(args[0]);
                const prev = counters.get(ym) ?? { quick_bounce_count: 0, circuit_breaker_hits: 0 };
                prev.circuit_breaker_hits += 1;
                counters.set(ym, prev);
              } else if (sql.includes('quick_bounce_count = quick_bounce_count + 1')) {
                const ym = String(args[0]);
                const prev = counters.get(ym) ?? { quick_bounce_count: 0, circuit_breaker_hits: 0 };
                prev.quick_bounce_count += 1;
                counters.set(ym, prev);
              } else if (sql.includes('INSERT INTO analytics_sessions')) {
                sessions.push({
                  session_id: args[0],
                  created_at_tw: args[1],
                  year_month: args[2],
                  source_from: args[3],
                });
              }
              return { success: true };
            },
          };
        },
      };
    },
  } as unknown as D1Database;

  return { db, sessions, messages, counters };
}

function makeEnv(db: D1Database, overrides: Partial<Env> = {}): Env {
  return {
    DB: db,
    IP_HASH_SALT: 'test-salt',
    TURNSTILE_SECRET_KEY: 'test-secret',
    TELEGRAM_BOT_TOKEN: 'bot-token',
    TELEGRAM_CHAT_ID: '123456',
    RATE_LIMIT_10M_MAX: '1',
    RATE_LIMIT_24H_MAX: '3',
    DAILY_MESSAGE_LIMIT: '30',
    ...overrides,
  };
}

describe('GET /api/site-config 動態設定解析', () => {
  it('填合法網址即自動啟用、留空或非法協定即自動隱藏', () => {
    const { db } = createMockD1();
    const env = makeEnv(db, {
      MAINTENANCE_MODE: 'false',
      LINK_104_URL: 'https://www.104.com.tw/example',
      LINK_CAKERESUME_URL: '',
      LINK_LINKEDIN_URL: 'javascript:alert(1)',
      LINK_GITHUB_URL: 'https://github.com/shueh-efa',
      LINK_FACEBOOK_URL: 'https://www.facebook.com/profile.php?id=100064070170484',
    });

    const result = resolveRemoteSiteConfig(env);
    expect(result.maintenanceMode).toBe(false);
    expect(result.links).toEqual([
      { id: '104', url: 'https://www.104.com.tw/example', enabled: true },
      { id: 'cakeresume', url: '', enabled: false },
      { id: 'linkedin', url: '', enabled: false },
      { id: 'github', url: 'https://github.com/shueh-efa', enabled: true },
      { id: 'facebook', url: 'https://www.facebook.com/profile.php?id=100064070170484', enabled: true },
    ]);
  });
});

describe('formatTelegramContactMessage HTML 格式化與防誤判連結', () => {
  it('Email 與一般文字換行包 <code> 支援一鍵複製，並正確逸出 HTML 字元', () => {
    const html = formatTelegramContactMessage({
      createdAtTw: '2026-12-07 10:55:00',
      senderName: 'A & B <團隊>',
      replyContact: 'hr@example.com',
      category: '職缺／面試邀約',
      messageBody: '測試 <hello> & hi',
    });
    expect(html).toContain('<b>回覆方式（點擊一鍵複製）：</b>\n<code>hr@example.com</code>');
    expect(html).toContain('A &amp; B &lt;團隊&gt;');
    expect(html).toContain('測試 &lt;hello&gt; &amp; hi');
  });

  it('純 http(s) 網址（如 LinkedIn）獨立換行不包 <code>，可直接點擊開啟', () => {
    const html = formatTelegramContactMessage({
      createdAtTw: '2026-12-07 10:55:00',
      senderName: '獵頭顧問',
      replyContact: 'https://www.linkedin.com/in/example',
      category: '職缺／面試邀約',
      messageBody: '歡迎聊聊',
    });
    expect(html).toContain('<b>回覆方式（點擊開啟連結）：</b>\nhttps://www.linkedin.com/in/example');
    expect(html).not.toContain('<code>https://www.linkedin.com/in/example</code>');
  });
});

describe('POST /api/contact 防機器人、限流、每日熔斷與推播', () => {
  const cors = { 'Access-Control-Allow-Origin': 'https://shueh-efa.github.io' };

  function buildRequest(body: Record<string, unknown>, ip = '203.0.113.10') {
    return new Request('https://api.example.com/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'CF-Connecting-IP': ip,
      },
      body: JSON.stringify(body),
    });
  }

  const validBody = {
    senderName: '林經理 / 某科技公司',
    replyContact: 'hr@example.com',
    category: '職缺／面試邀約',
    messageBody: '您好，想邀請您聊聊資深前端架構師職缺。',
    turnstileToken: 'valid-token',
  };

  it('Honeypot 被填值時靜默回傳 200 且不寫入 D1、不推播 Telegram', async () => {
    const { db, messages } = createMockD1();
    const mockFetch = vi.fn();
    const res = await handlePostContact(
      buildRequest({ ...validBody, website: 'http://spam.bot' }),
      makeEnv(db),
      undefined,
      cors,
      { fetchFn: mockFetch as unknown as typeof fetch },
    );
    expect(res.status).toBe(200);
    expect(messages.length).toBe(0);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('留言超過 1,000 字應回傳 400 MESSAGE_TOO_LONG', async () => {
    const { db } = createMockD1();
    const res = await handlePostContact(
      buildRequest({ ...validBody, messageBody: 'a'.repeat(1001) }),
      makeEnv(db),
      undefined,
      cors,
    );
    expect(res.status).toBe(400);
    const data = (await res.json()) as { code: string };
    expect(data.code).toBe('MESSAGE_TOO_LONG');
  });

  it('正常留言寫入 D1（不含明碼 IP）、推播 Telegram，且 10 分鐘內第 2 則被限流 429', async () => {
    const { db, messages } = createMockD1();
    const mockFetch = vi.fn().mockImplementation(async (url: string) => {
      if (url.includes('turnstile')) {
        return new Response(JSON.stringify({ success: true }), { status: 200 });
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    });

    const fixedNow = new Date('2026-12-03T06:00:00Z'); // 台灣時間 14:00:00
    const res1 = await handlePostContact(buildRequest(validBody, '198.51.100.7'), makeEnv(db), undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now: () => fixedNow,
    });
    expect(res1.status).toBe(200);
    expect(messages.length).toBe(1);
    expect(messages[0].ip_hash).not.toContain('198.51.100.7');
    expect(mockFetch).toHaveBeenCalledTimes(2); // Turnstile + Telegram

    // 3 分鐘後同 IP 再送 -> 應被 10 分鐘限流攔截
    const threeMinLater = new Date(fixedNow.getTime() + 180_000);
    const res2 = await handlePostContact(buildRequest(validBody, '198.51.100.7'), makeEnv(db), undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now: () => threeMinLater,
    });
    expect(res2.status).toBe(429);
    const d2 = (await res2.json()) as { code: string };
    expect(d2.code).toBe('RATE_LIMITED_10M');
  });

  it('達全站每日總量上限時觸發 503 熔斷並累加當月熔斷計數', async () => {
    const { db, counters } = createMockD1();
    const mockFetch = vi
      .fn()
      .mockImplementation(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const env = makeEnv(db, { DAILY_MESSAGE_LIMIT: '2' });
    const now = () => new Date('2026-12-03T06:00:00Z');

    // 不同 IP 送滿 2 則
    const r1 = await handlePostContact(buildRequest(validBody, '10.0.0.1'), env, undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now,
    });
    const r2 = await handlePostContact(buildRequest(validBody, '10.0.0.2'), env, undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now,
    });
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    // 第 3 則觸發熔斷
    const r3 = await handlePostContact(buildRequest(validBody, '10.0.0.3'), env, undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now,
    });
    expect(r3.status).toBe(503);
    const d3 = (await r3.json()) as { code: string };
    expect(d3.code).toBe('CIRCUIT_BREAKER_OPEN');
    expect(counters.get('2026-12')?.circuit_breaker_hits).toBe(1);
  });

  it('同 IP 24 小時內達 3 則上限時，第 4 則回傳 429 RATE_LIMITED_24H', async () => {
    const { db } = createMockD1();
    const mockFetch = vi
      .fn()
      .mockImplementation(async () => new Response(JSON.stringify({ success: true }), { status: 200 }));
    const env = makeEnv(db);
    const baseMs = new Date('2026-12-03T01:00:00Z').getTime();

    for (let i = 0; i < 3; i += 1) {
      const r = await handlePostContact(buildRequest(validBody, '203.0.113.99'), env, undefined, cors, {
        fetchFn: mockFetch as unknown as typeof fetch,
        now: () => new Date(baseMs + i * 20 * 60 * 1000), // 每次間隔 20 分鐘避開 10 分鐘限流
      });
      expect(r.status).toBe(200);
    }

    const r4 = await handlePostContact(buildRequest(validBody, '203.0.113.99'), env, undefined, cors, {
      fetchFn: mockFetch as unknown as typeof fetch,
      now: () => new Date(baseMs + 3 * 20 * 60 * 1000),
    });
    expect(r4.status).toBe(429);
    const d4 = (await r4.json()) as { code: string };
    expect(d4.code).toBe('RATE_LIMITED_24H');
  });
});

describe('POST /api/track 秒關計數與有效明細分離', () => {
  const cors = { 'Access-Control-Allow-Origin': 'https://shueh-efa.github.io' };

  it('quick_bounce 只累加當月計數，不寫入 analytics_sessions', async () => {
    const { db, sessions, counters } = createMockD1();
    const req = new Request('https://api.example.com/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ type: 'quick_bounce', sessionId: 's1' }),
    });
    const res = await handlePostTrack(req, makeEnv(db), cors, () => new Date('2026-12-03T06:00:00Z'));
    expect(res.status).toBe(200);
    expect(sessions.length).toBe(0);
    expect(counters.get('2026-12')?.quick_bounce_count).toBe(1);
  });

  it('session 寫入明細表並附帶台灣時間戳記', async () => {
    const { db, sessions } = createMockD1();
    const req = new Request('https://api.example.com/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'session',
        sessionId: 's2',
        sourceFrom: '104',
        deviceType: 'desktop',
        totalActiveSec: 45,
        pageDurations: { maintenance: 45 },
        interactions: [{ kind: 'external_link', targetId: 'github', count: 1, activeSec: 0 }],
      }),
    });
    const res = await handlePostTrack(req, makeEnv(db), cors, () => new Date('2026-12-03T06:00:05Z'));
    expect(res.status).toBe(200);
    expect(sessions.length).toBe(1);
    expect(sessions[0].created_at_tw).toBe('2026-12-03 14:00:05');
    expect(sessions[0].source_from).toBe('104');
  });
});
