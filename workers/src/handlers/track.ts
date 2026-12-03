import type { Env, TrackInteractionItem, TrackPayload } from '../types';
import { getTaiwanTimestamp, jsonResponse, sanitizePlainText } from '../utils';

const ALLOWED_DEVICES = new Set(['mobile', 'tablet', 'desktop']);
const ALLOWED_INTERACTION_KINDS = new Set([
  'external_link',
  'project_expand',
  'project_tech_expand',
  'filter_click',
  'pdf_print',
]);

export async function handlePostTrack(
  request: Request,
  env: Env,
  corsHeaders: Record<string, string>,
  now: () => Date = () => new Date(),
): Promise<Response> {
  // navigator.sendBeacon 可能送出 text/plain 或 application/json，兩者皆安全解析為 JSON
  let payload: TrackPayload;
  try {
    const rawText = await request.text();
    if (!rawText || rawText.length > 16384) {
      return jsonResponse({ ok: false, code: 'PAYLOAD_TOO_LARGE' }, 413, corsHeaders);
    }
    payload = JSON.parse(rawText) as TrackPayload;
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_JSON' }, 400, corsHeaders);
  }

  const ts = getTaiwanTimestamp(now());

  // 秒關過濾：不寫入明細列，只累加當月快速跳出計數器（一個月永遠只佔 1 列）
  if (payload.type === 'quick_bounce') {
    await env.DB.prepare(
      `INSERT INTO analytics_monthly_counters (year_month, quick_bounce_count, circuit_breaker_hits, updated_at_tw)
       VALUES (?1, 1, 0, ?2)
       ON CONFLICT(year_month) DO UPDATE SET
         quick_bounce_count = quick_bounce_count + 1,
         updated_at_tw = excluded.updated_at_tw`,
    )
      .bind(ts.yearMonth, ts.createdAtTw)
      .run();

    return jsonResponse({ ok: true, recorded: 'quick_bounce' }, 200, corsHeaders);
  }

  if (payload.type !== 'session') {
    return jsonResponse({ ok: false, code: 'UNKNOWN_TRACK_TYPE' }, 400, corsHeaders);
  }

  const sessionId = sanitizePlainText(payload.sessionId, 64) || `anon-${ts.epochSec}`;
  const sourceFrom = sanitizePlainText(payload.sourceFrom || 'direct', 48) || 'direct';
  const deviceType =
    typeof payload.deviceType === 'string' && ALLOWED_DEVICES.has(payload.deviceType)
      ? payload.deviceType
      : 'desktop';
  const totalActiveSec = Math.max(0, Math.min(86400, Math.round(Number(payload.totalActiveSec) || 0)));

  // 清洗各分頁停留秒數物件（上限 16 個鍵）
  const cleanDurations: Record<string, number> = {};
  if (payload.pageDurations && typeof payload.pageDurations === 'object') {
    for (const [k, v] of Object.entries(payload.pageDurations).slice(0, 16)) {
      const cleanKey = sanitizePlainText(k, 48);
      const sec = Math.max(0, Math.min(86400, Math.round(Number(v) || 0)));
      if (cleanKey && sec > 0) {
        cleanDurations[cleanKey] = sec;
      }
    }
  }

  // 清洗互動清單（上限 50 筆）
  const cleanInteractions: TrackInteractionItem[] = [];
  if (Array.isArray(payload.interactions)) {
    for (const item of payload.interactions.slice(0, 50)) {
      if (!item || typeof item !== 'object') continue;
      if (!ALLOWED_INTERACTION_KINDS.has(item.kind)) continue;
      const targetId = sanitizePlainText(item.targetId, 64);
      if (!targetId) continue;
      cleanInteractions.push({
        kind: item.kind,
        targetId,
        count: Math.max(1, Math.min(999, Math.round(Number(item.count) || 1))),
        activeSec: Math.max(0, Math.min(86400, Math.round(Number(item.activeSec) || 0))),
      });
    }
  }

  await env.DB.prepare(
    `INSERT INTO analytics_sessions (
       session_id, created_at_tw, year_month, source_from, device_type,
       total_active_sec, page_durations_json, interactions_json
     ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`,
  )
    .bind(
      sessionId,
      ts.createdAtTw,
      ts.yearMonth,
      sourceFrom,
      deviceType,
      totalActiveSec,
      JSON.stringify(cleanDurations),
      JSON.stringify(cleanInteractions),
    )
    .run();

  return jsonResponse({ ok: true, recorded: 'session', createdAtTw: ts.createdAtTw }, 200, corsHeaders);
}
