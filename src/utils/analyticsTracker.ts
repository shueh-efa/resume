import type { TrackingThresholds } from '../types/siteConfig';

export type InteractionKind =
  | 'external_link'
  | 'project_expand'
  | 'project_tech_expand'
  | 'filter_click'
  | 'pdf_print';

export interface MergedInteraction {
  kind: InteractionKind;
  targetId: string;
  count: number;
  activeSec: number;
}

export interface QuickBouncePayload {
  type: 'quick_bounce';
  sessionId: string;
}

export interface SessionTrackPayload {
  type: 'session';
  sessionId: string;
  sourceFrom: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  totalActiveSec: number;
  pageDurations: Record<string, number>;
  interactions: MergedInteraction[];
}

export type FlushTrackPayload = QuickBouncePayload | SessionTrackPayload;

/** 判斷是否為本機預覽環境（localhost 預設不送出正式統計資料，避免污染） */
export function isLocalhostHost(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase();
  return lower === 'localhost' || lower === '127.0.0.1' || lower === '::1' || lower.endsWith('.local');
}

/** 解析網址 ?from= 來源標記（如 ?from=104），未帶入則為 direct */
export function parseSourceFromSearch(search: string): string {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('from')?.trim();
    if (!raw) return 'direct';
    return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'direct';
  } catch {
    return 'direct';
  }
}

/**
 * 訪客行為追蹤核心狀態機（純邏輯，零 DOM 依賴，便於自動化單元測試驗證 5 條去雜訊規則）：
 * 1. 切分頁或連續 idleTimeoutSec（預設 30 秒）無操作即暫停累計有效秒數
 * 2. 進站未滿 quickBounceSec（預設 4 秒）且 0 點擊即離站 -> 回傳 quick_bounce（僅累加月計數）
 * 3. 單一分頁停留未滿 minPageStaySec（預設 2 秒）視為路過，不計入 pageDurations
 * 4. 專案卡片展開未滿 minCardExpandSec（預設 2 秒）即關閉視為誤觸，不計入有效展開
 * 5. 同一趟造訪重複展開同一張卡片 -> 合併為 1 筆並累計次數與總有效秒數
 */
export class ResumeAnalyticsEngine {
  private readonly sessionId: string;
  private readonly sourceFrom: string;
  private readonly deviceType: 'mobile' | 'tablet' | 'desktop';
  private readonly thresholds: TrackingThresholds;

  private currentPage: string;
  private currentPageActiveMs = 0;
  private totalActiveMs = 0;
  private totalClicks = 0;

  private isHidden = false;
  private lastTickMs: number;
  private lastActivityMs: number;

  private readonly pageDurationsMs = new Map<string, number>();
  private readonly openCards = new Map<string, { kind: 'project_expand' | 'project_tech_expand'; targetId: string; activeMs: number }>();
  private readonly mergedInteractions = new Map<string, { kind: InteractionKind; targetId: string; count: number; activeMs: number }>();

  constructor(options: {
    sessionId: string;
    sourceFrom: string;
    deviceType: 'mobile' | 'tablet' | 'desktop';
    initialPage: string;
    thresholds: TrackingThresholds;
    nowMs: number;
  }) {
    this.sessionId = options.sessionId;
    this.sourceFrom = options.sourceFrom;
    this.deviceType = options.deviceType;
    this.currentPage = options.initialPage;
    this.thresholds = options.thresholds;
    this.lastTickMs = options.nowMs;
    this.lastActivityMs = options.nowMs;
  }

  /** 推進時間計時器（僅於畫面可見且未超時閒置期間累加有效時間） */
  public tick(nowMs: number): void {
    if (nowMs <= this.lastTickMs) return;

    if (!this.isHidden) {
      const idleLimitMs = this.thresholds.idleTimeoutSec * 1000;
      const activeUntilMs = Math.min(nowMs, this.lastActivityMs + idleLimitMs);
      const activeDeltaMs = Math.max(0, activeUntilMs - this.lastTickMs);

      if (activeDeltaMs > 0) {
        this.totalActiveMs += activeDeltaMs;
        this.currentPageActiveMs += activeDeltaMs;
        for (const card of this.openCards.values()) {
          card.activeMs += activeDeltaMs;
        }
      }
    }

    this.lastTickMs = nowMs;
  }

  /** 記錄使用者操作（滑鼠移動／滾輪／按鍵／觸控），立刻解除閒置並恢復計時 */
  public recordActivity(nowMs: number): void {
    this.tick(nowMs);
    this.lastActivityMs = nowMs;
  }

  /** 處理瀏覽器切分頁或縮小視窗（Page Visibility API） */
  public setVisibility(hidden: boolean, nowMs: number): void {
    this.tick(nowMs);
    this.isHidden = hidden;
    if (!hidden) {
      this.lastActivityMs = nowMs;
    }
  }

  /** 切換分頁（套用規則 3：停留未滿 minPageStaySec 視為路過不計入） */
  public changePage(nextPage: string, nowMs: number): void {
    this.tick(nowMs);
    this.commitCurrentPageDuration();
    this.currentPage = nextPage;
    this.currentPageActiveMs = 0;
    this.lastActivityMs = nowMs;
  }

  /** 記錄單次點擊互動（如外部平台連結、篩選鈕、PDF 列印） */
  public recordClick(kind: 'external_link' | 'filter_click' | 'pdf_print', targetId: string, nowMs: number): void {
    this.recordActivity(nowMs);
    this.totalClicks += 1;

    const key = `${kind}:${targetId}`;
    const existing = this.mergedInteractions.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      this.mergedInteractions.set(key, { kind, targetId, count: 1, activeMs: 0 });
    }
  }

  /** 展開專案卡片（第 2 層或第 3 層技術細節） */
  public openCard(kind: 'project_expand' | 'project_tech_expand', targetId: string, nowMs: number): void {
    this.recordActivity(nowMs);
    this.totalClicks += 1;
    const key = `${kind}:${targetId}`;
    if (!this.openCards.has(key)) {
      this.openCards.set(key, { kind, targetId, activeMs: 0 });
    }
  }

  /** 收合專案卡片（套用規則 4 與規則 5：展開未滿 2 秒視為誤觸丟棄；有效展開則合併累計） */
  public closeCard(kind: 'project_expand' | 'project_tech_expand', targetId: string, nowMs: number): void {
    this.recordActivity(nowMs);
    const key = `${kind}:${targetId}`;
    const open = this.openCards.get(key);
    if (!open) return;
    this.openCards.delete(key);

    if (open.activeMs < this.thresholds.minCardExpandSec * 1000) {
      return;
    }
    this.mergeCardInteraction(open.kind, open.targetId, open.activeMs);
  }

  /** 結算並產出離站送件資料（套用規則 2：秒關過濾） */
  public buildFlushPayload(nowMs: number): FlushTrackPayload {
    this.tick(nowMs);
    this.commitCurrentPageDuration();

    // 結算尚未手動收合的已展開卡片
    for (const open of this.openCards.values()) {
      if (open.activeMs >= this.thresholds.minCardExpandSec * 1000) {
        this.mergeCardInteraction(open.kind, open.targetId, open.activeMs);
      }
    }
    this.openCards.clear();

    const totalActiveSec = Math.round(this.totalActiveMs / 1000);
    if (this.totalActiveMs < this.thresholds.quickBounceSec * 1000 && this.totalClicks === 0) {
      return {
        type: 'quick_bounce',
        sessionId: this.sessionId,
      };
    }

    const pageDurations: Record<string, number> = {};
    for (const [page, ms] of this.pageDurationsMs.entries()) {
      const sec = Math.round(ms / 1000);
      if (sec > 0) pageDurations[page] = sec;
    }

    const interactions: MergedInteraction[] = Array.from(this.mergedInteractions.values()).map((item) => ({
      kind: item.kind,
      targetId: item.targetId,
      count: item.count,
      activeSec: Math.round(item.activeMs / 1000),
    }));

    return {
      type: 'session',
      sessionId: this.sessionId,
      sourceFrom: this.sourceFrom,
      deviceType: this.deviceType,
      totalActiveSec,
      pageDurations,
      interactions,
    };
  }

  private commitCurrentPageDuration(): void {
    if (this.currentPageActiveMs >= this.thresholds.minPageStaySec * 1000) {
      const prev = this.pageDurationsMs.get(this.currentPage) ?? 0;
      this.pageDurationsMs.set(this.currentPage, prev + this.currentPageActiveMs);
    }
    this.currentPageActiveMs = 0;
  }

  private mergeCardInteraction(
    kind: 'project_expand' | 'project_tech_expand',
    targetId: string,
    activeMs: number,
  ): void {
    const key = `${kind}:${targetId}`;
    const existing = this.mergedInteractions.get(key);
    if (existing) {
      existing.count += 1;
      existing.activeMs += activeMs;
    } else {
      this.mergedInteractions.set(key, { kind, targetId, count: 1, activeMs });
    }
  }
}
