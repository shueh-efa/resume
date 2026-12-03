-- 個人履歷網站 Cloudflare D1 資料庫初始結構（三表分離）
-- 所有時間戳記均以台灣時間（UTC+8）精確到秒儲存，方便後台一眼辨識測試紀錄並手動刪除單筆

-- 1. 有效訪客停留秒數與互動明細表
CREATE TABLE IF NOT EXISTS analytics_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  created_at_tw TEXT NOT NULL,
  year_month TEXT NOT NULL,
  source_from TEXT NOT NULL DEFAULT 'direct',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  total_active_sec INTEGER NOT NULL DEFAULT 0,
  page_durations_json TEXT NOT NULL DEFAULT '{}',
  interactions_json TEXT NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_analytics_sessions_ym ON analytics_sessions (year_month);
CREATE INDEX IF NOT EXISTS idx_analytics_sessions_source ON analytics_sessions (source_from);

-- 2. 每月純數字計數表（一個月永遠只佔 1 列，杜絕秒關與熔斷雜訊塞爆空間）
CREATE TABLE IF NOT EXISTS analytics_monthly_counters (
  year_month TEXT PRIMARY KEY,
  quick_bounce_count INTEGER NOT NULL DEFAULT 0,
  circuit_breaker_hits INTEGER NOT NULL DEFAULT 0,
  updated_at_tw TEXT NOT NULL
);

-- 3. 外部私下留言表（純文字四欄位 ＋ 加密 IP 雜湊供頻率限制比對）
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at_tw TEXT NOT NULL,
  created_date_tw TEXT NOT NULL,
  created_at_epoch INTEGER NOT NULL,
  year_month TEXT NOT NULL,
  sender_name TEXT NOT NULL,
  reply_contact TEXT NOT NULL,
  category TEXT NOT NULL,
  message_body TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread'
);

CREATE INDEX IF NOT EXISTS idx_contact_messages_date ON contact_messages (created_date_tw);
CREATE INDEX IF NOT EXISTS idx_contact_messages_ip_time ON contact_messages (ip_hash, created_at_epoch);
CREATE INDEX IF NOT EXISTS idx_contact_messages_ym ON contact_messages (year_month);
