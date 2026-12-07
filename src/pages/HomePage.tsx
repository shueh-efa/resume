import { useState } from 'react';
import {
  ExternalArrowIcon,
  PlatformIcon,
  SketchCurvedArrow,
  SketchPenDoodle,
  SketchStarDoodle,
} from '../components/SketchIcons';
import { featuredProjects, profileContent } from '../data/contentLoader';
import type { RouteKey } from '../types/content';
import type { SiteConfig } from '../types/siteConfig';

interface HomePageProps {
  config: SiteConfig;
  onNavigate: (route: RouteKey, options?: { hash?: string }) => void;
  onExternalLinkClick: (linkId: string) => void;
}

export function HomePage({ config, onNavigate, onExternalLinkClick }: HomePageProps) {
  const [activeCompId, setActiveCompId] = useState<string>(profileContent.competencies[0]?.id ?? '');
  const enabledLinks = config.externalLinks.filter((item) => item.enabled && item.url.trim().length > 0);

  return (
    <div className="space-y-8">
      {/* Hero 頂部個人定位卡（活頁筆記本紅線＋裝訂孔＋紙膠帶） */}
      <section className="sketch-card sketch-notebook-page sketch-tape p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className="sketch-pill inline-flex items-center gap-2 px-3 py-1 text-xs font-hand font-bold"
            style={{ backgroundColor: 'var(--marker-yellow)' }}
          >
            <SketchPenDoodle className="w-4 h-4" />
            eFa&apos;s Field Notebook · {config.version}
          </span>
          <span className="text-sm font-hand font-semibold" style={{ color: 'var(--ink-muted)' }}>
            {config.site.ownerNameEn} ({config.site.ownerAlias})
          </span>
        </div>

        <div className="space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight flex flex-wrap items-center gap-2">
            <span className="sketch-underline">{config.site.ownerNameZh}</span>
            <span className="text-2xl sm:text-3xl font-hand font-bold" style={{ color: 'var(--pen-blue)' }}>
              ({config.site.ownerAlias})
            </span>
            <SketchStarDoodle className="w-6 h-6" />
          </h1>
          <p className="text-base sm:text-lg font-bold leading-snug">
            <span className="marker-yellow">{profileContent.headline}</span>
          </p>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {profileContent.subHeadline}
          </p>
        </div>

        {/* 4 格手繪便利貼背景標籤 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          {profileContent.quickFacts.map((fact) => (
            <div key={fact.label} className="sketch-sticky px-4 py-2.5">
              <div className="text-xs font-hand font-bold" style={{ color: 'var(--pen-blue)' }}>
                # {fact.label}
              </div>
              <div className="text-xs sm:text-sm font-bold mt-0.5">{fact.value}</div>
            </div>
          ))}
        </div>

        {/* 快捷行動按鈕 */}
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="sketch-card-interactive px-4 py-2.5 text-sm font-bold cursor-pointer"
            style={{ backgroundColor: 'var(--marker-yellow)' }}
          >
            瀏覽專案實戰庫 →
          </button>
          <button
            type="button"
            onClick={() => onNavigate('experience')}
            className="sketch-card-interactive px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            2007–2026 職涯時間軸
          </button>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="sketch-card-interactive px-4 py-2.5 text-sm font-semibold cursor-pointer"
          >
            私下留言與外部平台
          </button>
        </div>
      </section>

      {/* 3 件跨階段主打代表作 */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
              <span className="marker-green sketch-underline-red">精選 3 件跨階段代表作</span>
              <SketchCurvedArrow className="w-8 h-5 hidden sm:inline-block" />
            </h2>
            <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
              點擊任一代表作可直達專案實戰庫展開痛點、數據對比、Mermaid 系統流程圖與底層權衡細節
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className="text-xs sm:text-sm font-semibold underline underline-offset-4 cursor-pointer"
            style={{ color: 'var(--pen-blue)' }}
          >
            查看完整專案實戰庫 →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {featuredProjects.map((project) => {
            const topImpact = project.impactBadges[0];
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => onNavigate('projects', { hash: `project-${project.id}` })}
                className="sketch-card-interactive sketch-tape p-5 pt-6 text-left flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
                      {project.company}
                    </span>
                    <span className="text-[11px] font-mono-note" style={{ color: 'var(--ink-muted)' }}>
                      {project.period.split('（')[0]}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold leading-snug">{project.title}</h3>
                  {topImpact && (
                    <div
                      className="rounded-lg border px-2.5 py-2 text-xs space-y-0.5"
                      style={{
                        borderColor: 'var(--grid-line-major)',
                        backgroundColor: 'var(--paper-card-soft)',
                      }}
                    >
                      <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                        {topImpact.label}
                      </div>
                      <div className="font-bold">
                        <span className="marker-yellow">{topImpact.after}</span>
                      </div>
                    </div>
                  )}
                  <p className="text-xs leading-relaxed line-clamp-3" style={{ color: 'var(--ink-secondary)' }}>
                    {project.layer1Summary}
                  </p>
                </div>

                <div className="text-xs font-bold flex items-center justify-between pt-2 border-t border-dashed" style={{ borderColor: 'var(--grid-line-major)', color: 'var(--pen-blue)' }}>
                  <span>展開完整三層解析</span>
                  <span>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 四大核心能力互動矩陣 */}
      <section className="sketch-card p-6 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">四大核心能力矩陣</h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-muted)' }}>
            點選不同能力面向，檢視對應公司與專案的實戰佐證
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {profileContent.competencies.map((comp) => {
            const isActive = comp.id === activeCompId;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => setActiveCompId(comp.id)}
                className="sketch-card-interactive p-3.5 text-left cursor-pointer"
                style={{
                  backgroundColor: isActive ? 'var(--marker-yellow)' : 'var(--paper-card-soft)',
                }}
              >
                <span className="text-[11px] font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
                  {comp.tag}
                </span>
                <div className="text-xs sm:text-sm font-extrabold mt-0.5 leading-snug">
                  {comp.title}
                </div>
              </button>
            );
          })}
        </div>

        {profileContent.competencies
          .filter((comp) => comp.id === activeCompId)
          .map((comp) => (
            <div
              key={comp.id}
              className="rounded-xl border-2 p-4 sm:p-5 space-y-3"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <div>
                <h3 className="text-base font-extrabold">{comp.title}</h3>
                <p className="text-xs sm:text-sm mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                  {comp.summary}
                </p>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {comp.points.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-note text-xs mt-0.5 shrink-0" style={{ color: 'var(--pen-blue)' }}>
                      ✦
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </section>

      {/* 個人價值觀與外部平台快速入口 */}
      <section className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="sketch-card p-6 lg:col-span-3 space-y-3">
          <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-red)' }}>
            ★ 工作信念與求職方向
          </span>
          <blockquote className="text-lg sm:text-xl font-extrabold leading-snug">
            「<span className="marker-yellow">{profileContent.philosophy.quote}</span>」
          </blockquote>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {profileContent.philosophy.detail}
          </p>
          <p className="text-xs sm:text-sm leading-relaxed pt-2 border-t border-dashed" style={{ borderColor: 'var(--grid-line-major)', color: 'var(--ink-secondary)' }}>
            {profileContent.careerGoals}
          </p>
        </div>

        <div className="sketch-card p-6 lg:col-span-2 space-y-3">
          <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
            🔗 公開與平台快速入口
          </span>
          <div className="space-y-2.5">
            {enabledLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onExternalLinkClick(link.id)}
                className="sketch-card-interactive p-3 flex items-center justify-between gap-2.5 group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <PlatformIcon id={link.id} className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold truncate">{link.label}</div>
                    <div className="text-[11px] truncate" style={{ color: 'var(--ink-muted)' }}>
                      {link.description}
                    </div>
                  </div>
                </div>
                <ExternalArrowIcon className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
