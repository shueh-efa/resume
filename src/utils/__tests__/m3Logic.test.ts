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

describe('M3 首波精華內容與職缺視角篩選', () => {
  it('首波 3 件主打代表作皆完整載入並具三層結構與 Mermaid 圖表', () => {
    expect(allProjects.length).toBeGreaterThanOrEqual(3);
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
