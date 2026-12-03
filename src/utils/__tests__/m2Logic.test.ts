import { describe, expect, it } from 'vitest';
import type { SiteConfig } from '../../types/siteConfig';
import {
  isLocalhostHost,
  parseSourceFromSearch,
  ResumeAnalyticsEngine,
} from '../analyticsTracker';
import { mergeRemoteSiteConfig } from '../mergeSiteConfig';

const defaultThresholds = {
  enabled: true,
  idleTimeoutSec: 30,
  quickBounceSec: 4,
  minPageStaySec: 2,
  minCardExpandSec: 2,
};

describe('ResumeAnalyticsEngine（5 條去雜訊規則）', () => {
  it('規則 1：切分頁暫停計時，且連續 30 秒無操作自動暫停', () => {
    const engine = new ResumeAnalyticsEngine({
      sessionId: 't1',
      sourceFrom: '104',
      deviceType: 'desktop',
      initialPage: 'home',
      thresholds: defaultThresholds,
      nowMs: 0,
    });

    // 進站 10 秒（有效 10 秒），接著切分頁 60 秒（應計 0 秒）
    engine.setVisibility(true, 10_000);
    engine.setVisibility(false, 70_000);
    // 回來後發呆 50 秒（僅前 30 秒算有效，後 20 秒閒置暫停）
    const payload = engine.buildFlushPayload(120_000);

    expect(payload.type).toBe('session');
    if (payload.type === 'session') {
      expect(payload.totalActiveSec).toBe(40);
      expect(payload.pageDurations.home).toBe(40);
    }
  });

  it('規則 2：進站未滿 4 秒且 0 點擊輸出 quick_bounce；有點擊則記錄 session', () => {
    const bounceEngine = new ResumeAnalyticsEngine({
      sessionId: 't2a',
      sourceFrom: 'direct',
      deviceType: 'mobile',
      initialPage: 'maintenance',
      thresholds: defaultThresholds,
      nowMs: 0,
    });
    expect(bounceEngine.buildFlushPayload(3_500)).toEqual({
      type: 'quick_bounce',
      sessionId: 't2a',
    });

    const clickEngine = new ResumeAnalyticsEngine({
      sessionId: 't2b',
      sourceFrom: 'linkedin',
      deviceType: 'mobile',
      initialPage: 'maintenance',
      thresholds: defaultThresholds,
      nowMs: 0,
    });
    clickEngine.recordClick('external_link', 'github', 2_000);
    const res = clickEngine.buildFlushPayload(3_000);
    expect(res.type).toBe('session');
  });

  it('規則 3：路過分頁未滿 2 秒不計入 pageDurations', () => {
    const engine = new ResumeAnalyticsEngine({
      sessionId: 't3',
      sourceFrom: 'direct',
      deviceType: 'desktop',
      initialPage: 'home',
      thresholds: defaultThresholds,
      nowMs: 0,
    });
    engine.changePage('projects', 1_500); // home 僅 1.5s -> 捨棄
    const payload = engine.buildFlushPayload(6_500); // projects 5s -> 保留
    expect(payload.type).toBe('session');
    if (payload.type === 'session') {
      expect(payload.pageDurations).toEqual({ projects: 5 });
    }
  });

  it('規則 4 與 5：卡片展開未滿 2 秒視為誤觸丟棄；重複有效展開合併累計', () => {
    const engine = new ResumeAnalyticsEngine({
      sessionId: 't4',
      sourceFrom: 'cakeresume',
      deviceType: 'desktop',
      initialPage: 'projects',
      thresholds: defaultThresholds,
      nowMs: 0,
    });

    // 誤觸 1.2 秒
    engine.openCard('project_expand', 'dcs', 1_000);
    engine.closeCard('project_expand', 'dcs', 2_200);

    // 第 1 次有效展開 3 秒
    engine.openCard('project_expand', 'dcs', 3_000);
    engine.closeCard('project_expand', 'dcs', 6_000);

    // 第 2 次有效展開 4 秒
    engine.openCard('project_expand', 'dcs', 7_000);
    engine.closeCard('project_expand', 'dcs', 11_000);

    const payload = engine.buildFlushPayload(12_000);
    expect(payload.type).toBe('session');
    if (payload.type === 'session') {
      expect(payload.interactions).toEqual([
        { kind: 'project_expand', targetId: 'dcs', count: 2, activeSec: 7 },
      ]);
    }
  });
});

describe('本機防污染與來源參數解析', () => {
  it('localhost 與 127.0.0.1 判定為本機，正式網域不為本機', () => {
    expect(isLocalhostHost('localhost')).toBe(true);
    expect(isLocalhostHost('127.0.0.1')).toBe(true);
    expect(isLocalhostHost('shueh-efa.github.io')).toBe(false);
  });

  it('正確解析 ?from= 來源參數', () => {
    expect(parseSourceFromSearch('?from=104')).toBe('104');
    expect(parseSourceFromSearch('?from=company_abc')).toBe('company_abc');
    expect(parseSourceFromSearch('')).toBe('direct');
  });
});

describe('mergeRemoteSiteConfig 遠端合併與本地備援', () => {
  const baseConfig: SiteConfig = {
    maintenanceMode: true,
    version: 'v0.2',
    api: { baseUrl: 'https://api.example.com', turnstileSiteKey: '' },
    site: {
      title: 't',
      description: 'd',
      ownerNameZh: '薛威明',
      ownerNameEn: 'Wei-Ming Hsueh',
      ownerAlias: 'eFa',
      headline: 'h',
      subHeadline: 's',
    },
    maintenance: { badge: 'b', title: 't', description: 'd', nextMilestoneHint: 'n', updatedAt: '2026-12-03' },
    externalLinks: [
      { id: '104', label: '104 人力銀行', description: 'desc', url: '', enabled: false, category: 'job-platform' },
      { id: 'github', label: 'GitHub', description: 'desc', url: 'https://github.com/shueh-efa', enabled: true, category: 'tech-channel' },
    ],
    tracking: defaultThresholds,
  };

  it('遠端回應覆蓋 maintenanceMode 與指定平台連結，並保留本地中文標籤', () => {
    const merged = mergeRemoteSiteConfig(baseConfig, {
      maintenanceMode: false,
      links: [{ id: '104', url: 'https://www.104.com.tw/my-profile', enabled: true }],
      source: 'cloudflare-worker',
    });

    expect(merged.maintenanceMode).toBe(false);
    expect(merged.externalLinks[0]).toMatchObject({
      id: '104',
      label: '104 人力銀行',
      url: 'https://www.104.com.tw/my-profile',
      enabled: true,
    });
    expect(merged.externalLinks[1].enabled).toBe(true);
  });

  it('遠端為 null 時退回本地備援設定', () => {
    expect(mergeRemoteSiteConfig(baseConfig, null)).toEqual(baseConfig);
  });
});
