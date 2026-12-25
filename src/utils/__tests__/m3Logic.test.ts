import { describe, expect, it } from 'vitest';
import {
  allProjects,
  experienceContent,
  featuredProjects,
  filterProjectsByCategory,
  knowledgeContent,
  profileContent,
} from '../../data/contentLoader';
import { ResumeAnalyticsEngine } from '../analyticsTracker';
import { buildRouteUrl, parseRouteFromPathname } from '../router';
import {
  calculateTenureSummary,
  formatActiveRoleDuration,
  hydrateProfileWithTenure,
} from '../tenureCalculator';

describe('M3 五大分頁路由與網址解析', () => {
  it('能正確解析 /resume/ 與四個子路由並容錯結尾斜線', () => {
    expect(parseRouteFromPathname('/resume/')).toBe('home');
    expect(parseRouteFromPathname('/resume')).toBe('home');
    expect(parseRouteFromPathname('/resume/projects')).toBe('projects');
    expect(parseRouteFromPathname('/resume/projects/')).toBe('projects');
    expect(parseRouteFromPathname('/resume/experience')).toBe('experience');
    expect(parseRouteFromPathname('/resume/knowledge')).toBe('knowledge');
    expect(parseRouteFromPathname('/resume/contact')).toBe('contact');
    expect(parseRouteFromPathname('/resume/unknown-page')).toBe('home');
  });

  it('組裝路由網址時保留來源追蹤參數 ?from= 與區塊錨點', () => {
    expect(buildRouteUrl('home', '?from=104')).toBe('/resume/?from=104');
    expect(buildRouteUrl('projects', '?from=linkedin', 'project-dcs')).toBe(
      '/resume/projects?from=linkedin#project-dcs',
    );
  });
});

describe('M3 / M4 完整 11 件專案內容與職缺視角篩選', () => {
  it('完整 11 件專案皆載入、排序 1..11 無重號，並具三層結構與 Mermaid 圖表', () => {
    expect(allProjects).toHaveLength(11);
    expect(allProjects.map((p) => p.order)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    expect(featuredProjects.map((p) => p.id)).toEqual(['project-s', 'dcs', 'igs-timeline']);

    for (const project of allProjects) {
      expect(project.company.length).toBeGreaterThan(0);
      expect(project.productType.length).toBeGreaterThan(0);
      expect(project.impactBadges.length).toBeGreaterThanOrEqual(2);
      expect(project.layer2.coreHighlights.length).toBeGreaterThanOrEqual(2);
      expect(project.layer3.architectureNotes.length).toBeGreaterThanOrEqual(2);
      expect(project.mermaidDiagram?.code.length).toBeGreaterThan(20);
    }
  });

  it('職缺視角篩選鈕能準確篩選出對應專案', () => {
    expect(filterProjectsByCategory(allProjects, 'all')).toHaveLength(allProjects.length);
    const simProjects = filterProjectsByCategory(allProjects, 'simulation');
    expect(simProjects.map((p) => p.id)).toContain('igs-timeline');
    const mgmtProjects = filterProjectsByCategory(allProjects, 'management');
    expect(mgmtProjects.map((p) => p.id)).toEqual(expect.arrayContaining(['project-s', 'dcs']));
  });

  it('個人總覽、2007–2026 時間軸與 4 張手繪筆記結構完整', () => {
    expect(profileContent.competencies).toHaveLength(4);
    expect(experienceContent.roles.length).toBeGreaterThanOrEqual(6);
    expect(knowledgeContent.handDrawnNotes).toHaveLength(4);
    for (const note of knowledgeContent.handDrawnNotes) {
      expect(note.image.startsWith('/resume/assets/knowledge_ops/')).toBe(true);
    }
  });
});

describe('M3 追蹤引擎互動事件整合驗證', () => {
  it('記錄分頁切換、篩選鈕、第 2/3 層展開與 PDF 列印，並過濾 <2 秒誤觸', () => {
    const engine = new ResumeAnalyticsEngine({
      sessionId: 'm3-test-session',
      sourceFrom: 'cakeresume',
      deviceType: 'desktop',
      initialPage: 'home',
      thresholds: {
        enabled: true,
        idleTimeoutSec: 30,
        quickBounceSec: 4,
        minPageStaySec: 2,
        minCardExpandSec: 2,
      },
      nowMs: 0,
    });

    // 首頁停留 5 秒後切到專案頁
    engine.changePage('projects', 5000);
    // 點擊篩選鈕
    engine.recordClick('filter_click', 'architecture', 6000);
    // 誤觸展開 project-s 僅 1 秒就關（應被過濾）
    engine.openCard('project_expand', 'project-s', 7000);
    engine.closeCard('project_expand', 'project-s', 8000);
    // 正式展開 dcs 第 2 層 4 秒、第 3 層 3 秒
    engine.openCard('project_expand', 'dcs', 9000);
    engine.openCard('project_tech_expand', 'dcs', 10000);
    engine.closeCard('project_tech_expand', 'dcs', 13000);
    engine.closeCard('project_expand', 'dcs', 14000);
    // 點擊列印 PDF
    engine.recordClick('pdf_print', 'a4_resume', 15000);

    const payload = engine.buildFlushPayload(16000);
    expect(payload.type).toBe('session');
    if (payload.type === 'session') {
      expect(payload.pageDurations).toEqual({ home: 5, projects: 11 });
      expect(payload.interactions).toEqual(
        expect.arrayContaining([
          { kind: 'filter_click', targetId: 'architecture', count: 1, activeSec: 0 },
          { kind: 'project_expand', targetId: 'dcs', count: 1, activeSec: 5 },
          { kind: 'project_tech_expand', targetId: 'dcs', count: 1, activeSec: 3 },
          { kind: 'pdf_print', targetId: 'a4_resume', count: 1, activeSec: 0 },
        ]),
      );
      expect(payload.interactions.find((i) => i.targetId === 'project-s')).toBeUndefined();
    }
  });
});

describe('M4 在職與管理年資依當天日期自動判定計算', () => {
  it('最新一筆在職且為管理人時，依當天日期自動累加管理年資與在職期間，跨公司同月份自動去重', () => {
    // 2026-12-21：鈊象後期(2013-10..2015-03 = 18) + 費米(2015-04..2016-06 = 15) + 無限連結(2020-04..2026-12 = 81) = 114 個月 => 9+ 年
    const dec2026 = new Date('2026-12-21T10:00:00+08:00');
    const summary2026 = calculateTenureSummary(experienceContent.roles, dec2026);
    expect(summary2026.latestIsActiveManager).toBe(true);
    expect(summary2026.managementMonths).toBe(114);
    expect(summary2026.managementYears).toBe(9);
    expect(summary2026.activeEndYear).toBe(2026);
    expect(formatActiveRoleDuration(experienceContent.roles[0], dec2026)).toBe('6+ 年');

    // 推進至 2027-06-15：自動滿 120 個月升級為 10+ 年，無限連結在職亦自動升為 7+ 年，時間軸終點變 2027
    const jun2027 = new Date('2027-06-15T10:00:00+08:00');
    const summary2027 = calculateTenureSummary(experienceContent.roles, jun2027);
    expect(summary2027.managementMonths).toBe(120);
    expect(summary2027.managementYears).toBe(10);
    expect(summary2027.activeEndYear).toBe(2027);
    expect(formatActiveRoleDuration(experienceContent.roles[0], jun2027)).toBe('7+ 年');

    const hydrated = hydrateProfileWithTenure(
      {
        ...profileContent,
        quickFacts: [{ label: '帶隊經歷', value: '{{managementYears}}+ 年團隊管理' }],
      },
      summary2027,
    );
    expect(hydrated.quickFacts[0].value).toBe('10+ 年團隊管理');
  });

  it('若未來最新一筆在職履歷非管理職（isManagement = false），管理年資自動停在歷史管理月數不誤加', () => {
    const rolesWithIcLatest = [
      {
        ...experienceContent.roles[0],
        id: 'future-ic-role',
        startDate: '2027-01',
        endDate: null,
        isCurrent: true,
        isManagement: false,
      },
      {
        ...experienceContent.roles[0],
        endDate: '2026-12',
        isCurrent: false,
        isManagement: true,
      },
      ...experienceContent.roles.slice(1),
    ];

    const summary2029 = calculateTenureSummary(
      rolesWithIcLatest,
      new Date('2029-10-01T10:00:00+08:00'),
    );
    expect(summary2029.latestIsActiveManager).toBe(false);
    expect(summary2029.managementMonths).toBe(114);
    expect(summary2029.managementYears).toBe(9);
    expect(summary2029.activeEndYear).toBe(2029);
  });
});
