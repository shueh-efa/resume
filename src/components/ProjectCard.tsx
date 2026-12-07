import { useEffect, useState } from 'react';
import type { ThemeMode } from '../hooks/useTheme';
import type { ProjectItem } from '../types/content';
import type { LightboxImage } from './LightboxModal';
import { MermaidDiagram } from './MermaidDiagram';
import { ExternalArrowIcon } from './SketchIcons';

interface ProjectCardProps {
  project: ProjectItem;
  theme: ThemeMode;
  defaultExpanded?: boolean;
  onCardOpen: (level: 'project_expand' | 'project_tech_expand', projectId: string) => void;
  onCardClose: (level: 'project_expand' | 'project_tech_expand', projectId: string) => void;
  onExternalLinkClick: (linkId: string) => void;
  onOpenLightbox: (img: LightboxImage) => void;
}

const CATEGORY_LABEL: Record<ProjectItem['categories'][number], string> = {
  architecture: '底層架構與效能',
  'ai-tooling': 'AI 輔助與工具鏈',
  management: '團隊管理與製作',
  simulation: '模擬與體感跨界',
};

/**
 * 專案實戰庫三層漸進式展開卡片：
 * - 第 1 層（5 秒掃描）：公司＋產品定位＋專案名稱、角色、改善前後戰果標籤、一句話摘要
 * - 第 2 層（1 分鐘閱讀）：解決痛點、改善前後對比表、核心架構條列、Mermaid 系統流程圖與圖影
 * - 第 3 層（技術主管深挖）：收合式「底層技術與權衡取捨細節」
 */
export function ProjectCard({
  project,
  theme,
  defaultExpanded = false,
  onCardOpen,
  onCardClose,
  onExternalLinkClick,
  onOpenLightbox,
}: ProjectCardProps) {
  const [layer2Open, setLayer2Open] = useState(defaultExpanded);
  const [layer3Open, setLayer3Open] = useState(false);

  useEffect(() => {
    if (defaultExpanded && !layer2Open) {
      setLayer2Open(true);
      onCardOpen('project_expand', project.id);
    }
    // 僅於網址指定預展開該專案時觸發一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultExpanded]);

  const toggleLayer2 = () => {
    if (layer2Open) {
      setLayer2Open(false);
      onCardClose('project_expand', project.id);
      if (layer3Open) {
        setLayer3Open(false);
        onCardClose('project_tech_expand', project.id);
      }
    } else {
      setLayer2Open(true);
      onCardOpen('project_expand', project.id);
    }
  };

  const toggleLayer3 = () => {
    if (layer3Open) {
      setLayer3Open(false);
      onCardClose('project_tech_expand', project.id);
    } else {
      setLayer3Open(true);
      onCardOpen('project_tech_expand', project.id);
    }
  };

  return (
    <article id={`project-${project.id}`} className="sketch-card p-5 sm:p-7 space-y-5 scroll-mt-24">
      {/* 第 1 層：5 秒掃描外觀 */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="sketch-pill px-2.5 py-0.5 text-xs font-mono-note font-semibold"
              style={{ backgroundColor: 'var(--marker-yellow)' }}
            >
              {project.company}
            </span>
            <span className="text-xs font-mono-note" style={{ color: 'var(--ink-muted)' }}>
              {project.period}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {project.categories.map((cat) => (
              <span
                key={cat}
                className="px-2 py-0.5 rounded-md text-[11px] font-medium border"
                style={{
                  borderColor: 'var(--grid-line-major)',
                  backgroundColor: 'var(--paper-card-soft)',
                  color: 'var(--ink-secondary)',
                }}
              >
                {CATEGORY_LABEL[cat]}
              </span>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs sm:text-sm font-medium" style={{ color: 'var(--pen-blue)' }}>
            {project.productType}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight mt-0.5">
            {project.title}
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--ink-secondary)' }}>
            <strong className="font-semibold">擔任角色：</strong>
            {project.role}　｜　
            <span style={{ color: 'var(--ink-muted)' }}>{project.status}</span>
          </p>
        </div>

        {/* 改善前後數據對比標籤（視覺積木 1） */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
          {project.impactBadges.map((badge) => (
            <div
              key={badge.label}
              className="rounded-xl border-2 px-3.5 py-2.5 space-y-1"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <div className="text-[11px] font-mono-note font-semibold" style={{ color: 'var(--ink-muted)' }}>
                {badge.label}
              </div>
              <div className="text-xs line-through opacity-70" style={{ color: 'var(--ink-secondary)' }}>
                {badge.before}
              </div>
              <div className="text-xs sm:text-sm font-bold">
                <span className="marker-green">→ {badge.after}</span>
              </div>
            </div>
          ))}
        </div>

        <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
          {project.layer1Summary}
        </p>

        {/* 技術標籤與第 2 層展開按鈕 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap gap-1.5">
            {project.techStack.map((tech) => (
              <span
                key={tech}
                className="px-2 py-0.5 rounded text-[11px] font-mono-note"
                style={{
                  backgroundColor: 'var(--paper-card-soft)',
                  color: 'var(--ink-muted)',
                }}
              >
                #{tech}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleLayer2}
            aria-expanded={layer2Open}
            className="sketch-card-interactive px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer shrink-0"
            style={{
              backgroundColor: layer2Open ? 'var(--marker-yellow)' : 'var(--paper-card)',
            }}
          >
            {layer2Open ? '收合專案詳情 ▲' : '展開痛點、對比與架構圖 ▼'}
          </button>
        </div>
      </div>

      {/* 第 2 層：1 分鐘閱讀詳情 */}
      {layer2Open && (
        <div
          className="pt-5 border-t-2 border-dashed space-y-5"
          style={{ borderColor: 'var(--grid-line-major)' }}
        >
          {/* 解決之真實痛點 */}
          <div className="space-y-1.5">
            <h3 className="text-sm font-extrabold flex items-center gap-1.5">
              <span style={{ color: 'var(--pen-red)' }}>●</span> 解決之真實痛點
            </h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {project.layer2.painPoint}
            </p>
          </div>

          {/* 改善前後對比表 */}
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold flex items-center gap-1.5">
              <span style={{ color: 'var(--pen-blue)' }}>●</span> 改善前後關鍵對比
            </h3>
            <div className="grid grid-cols-1 gap-2">
              {project.layer2.comparisons.map((row) => (
                <div
                  key={row.item}
                  className="rounded-lg border px-3.5 py-2.5 text-xs sm:text-sm grid grid-cols-1 sm:grid-cols-[140px_1fr_1fr] gap-2 items-start"
                  style={{
                    borderColor: 'var(--grid-line-major)',
                    backgroundColor: 'var(--paper-card-soft)',
                  }}
                >
                  <div className="font-bold">{row.item}</div>
                  <div style={{ color: 'var(--ink-muted)' }}>
                    <span className="font-mono-note text-[11px] mr-1">改善前：</span>
                    {row.before}
                  </div>
                  <div className="font-medium">
                    <span className="font-mono-note text-[11px] mr-1" style={{ color: 'var(--pen-blue)' }}>
                      改善後：
                    </span>
                    {row.after}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 核心架構條列 */}
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold flex items-center gap-1.5">
              <span style={{ color: 'var(--pen-blue)' }}>●</span> 核心架構與交付實績
            </h3>
            <ul className="space-y-2 text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {project.layer2.coreHighlights.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="font-mono-note text-xs mt-1 shrink-0" style={{ color: 'var(--pen-blue)' }}>
                    0{idx + 1}.
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* 專案圖影展示（若日後 M4 補齊實機圖／≤10 秒短片自動顯示） */}
          {project.media && project.media.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {project.media.map((item) =>
                item.type === 'image' ? (
                  <button
                    key={item.src}
                    type="button"
                    onClick={() =>
                      onOpenLightbox({
                        src: item.src,
                        alt: item.alt,
                        title: project.title,
                        caption: item.caption,
                      })
                    }
                    className="sketch-card-interactive p-2 text-left cursor-zoom-in"
                  >
                    <img
                      src={item.src}
                      alt={item.alt}
                      loading="lazy"
                      className="w-full h-44 object-cover rounded-lg"
                    />
                    {item.caption && (
                      <p className="text-xs mt-1.5 px-1" style={{ color: 'var(--ink-muted)' }}>
                        {item.caption}（點擊放大）
                      </p>
                    )}
                  </button>
                ) : (
                  <div key={item.src} className="sketch-card p-2">
                    <video
                      src={item.src}
                      autoPlay
                      loop
                      muted
                      playsInline
                      className="w-full h-44 object-cover rounded-lg"
                    />
                    {item.caption && (
                      <p className="text-xs mt-1.5 px-1" style={{ color: 'var(--ink-muted)' }}>
                        {item.caption}
                      </p>
                    )}
                  </div>
                ),
              )}
            </div>
          )}

          {/* Mermaid 純文字系統流程圖（視覺積木 3） */}
          {project.mermaidDiagram && (
            <MermaidDiagram
              title={project.mermaidDiagram.title}
              caption={project.mermaidDiagram.caption}
              code={project.mermaidDiagram.code}
              theme={theme}
            />
          )}

          {/* 公開外部連結 */}
          {project.externalLinks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {project.externalLinks.map((link) => (
                <a
                  key={link.url}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onExternalLinkClick(`project_${project.id}`)}
                  className="sketch-pill inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold hover:opacity-80"
                  style={{ backgroundColor: 'var(--paper-card-soft)' }}
                >
                  {link.label}
                  <ExternalArrowIcon className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          )}

          {/* 第 3 層：收合式「底層技術與權衡取捨細節」 */}
          <div className="pt-2">
            <button
              type="button"
              onClick={toggleLayer3}
              aria-expanded={layer3Open}
              className="w-full sm:w-auto sketch-pill px-4 py-2 text-xs sm:text-sm font-bold cursor-pointer transition-colors"
              style={{
                backgroundColor: layer3Open ? 'var(--marker-green)' : 'var(--paper-card-soft)',
              }}
            >
              {layer3Open
                ? '收合底層技術與權衡取捨細節 ▲'
                : '🔍 展開底層技術與權衡取捨細節（供技術主管深挖）▼'}
            </button>

            {layer3Open && (
              <div
                className="mt-3 rounded-xl border-2 p-4 space-y-3.5"
                style={{
                  borderColor: 'var(--sketch-border)',
                  backgroundColor: 'var(--paper-card-soft)',
                }}
              >
                <p className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-red)' }}>
                  ★ 技術決策與權衡取捨（Why this over that）
                </p>
                {project.layer3.architectureNotes.map((note) => (
                  <div
                    key={note.title}
                    className="rounded-lg border p-3.5 space-y-1"
                    style={{
                      borderColor: 'var(--grid-line-major)',
                      backgroundColor: 'var(--paper-card)',
                    }}
                  >
                    <h4 className="text-sm font-bold">{note.title}</h4>
                    <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {note.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
