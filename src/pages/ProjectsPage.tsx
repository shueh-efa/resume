import { useEffect, useMemo, useState } from 'react';
import type { LightboxImage } from '../components/LightboxModal';
import { ProjectCard } from '../components/ProjectCard';
import { allProjects, filterProjectsByCategory, PROJECT_FILTERS } from '../data/contentLoader';
import type { ThemeMode } from '../hooks/useTheme';
import type { ProjectCategory } from '../types/content';

interface ProjectsPageProps {
  theme: ThemeMode;
  onFilterClick: (filterId: string) => void;
  onCardOpen: (level: 'project_expand' | 'project_tech_expand', projectId: string) => void;
  onCardClose: (level: 'project_expand' | 'project_tech_expand', projectId: string) => void;
  onExternalLinkClick: (linkId: string) => void;
  onOpenLightbox: (img: LightboxImage) => void;
}

export function ProjectsPage({
  theme,
  onFilterClick,
  onCardOpen,
  onCardClose,
  onExternalLinkClick,
  onOpenLightbox,
}: ProjectsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<ProjectCategory>('all');
  const [targetHashProjectId, setTargetHashProjectId] = useState<string>('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash.replace(/^#project-/, '').trim();
    if (hash) {
      setTargetHashProjectId(hash);
    }
  }, []);

  const visibleProjects = useMemo(
    () => filterProjectsByCategory(allProjects, selectedCategory),
    [selectedCategory],
  );

  const handleSelectFilter = (filterId: ProjectCategory) => {
    setSelectedCategory(filterId);
    onFilterClick(filterId);
  };

  return (
    <div className="space-y-6">
      <section className="sketch-card sketch-notebook-page p-5 sm:p-7 space-y-4">
        <div className="space-y-1.5">
          <span className="text-sm font-hand font-bold" style={{ color: 'var(--pen-blue)' }}>
            PROJECTS SHOWCASE · 三層漸進式閱讀
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            <span className="sketch-underline">專案實戰庫</span>
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            每件專案皆採三層設計：先用 5 秒掃描改善前後戰果，點開可閱讀痛點與 Mermaid 系統流程圖，最底層提供技術主管深挖架構權衡取捨。
          </p>
        </div>

        {/* 頂部職缺視角篩選鈕 */}
        <div className="space-y-2">
          <div className="text-xs font-mono-note" style={{ color: 'var(--ink-muted)' }}>
            依職缺視角一鍵篩選：
          </div>
          <div className="flex flex-wrap gap-2">
            {PROJECT_FILTERS.map((filter) => {
              const active = selectedCategory === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => handleSelectFilter(filter.id)}
                  aria-pressed={active}
                  className="sketch-pill px-3.5 py-1.5 text-xs sm:text-sm font-bold cursor-pointer transition-transform active:translate-y-0.5"
                  style={{
                    backgroundColor: active ? 'var(--marker-yellow)' : 'var(--paper-card-soft)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-note pt-1 border-t border-dashed" style={{ borderColor: 'var(--grid-line-major)', color: 'var(--ink-muted)' }}>
          <span>
            目前顯示 <strong style={{ color: 'var(--ink-primary)' }}>{visibleProjects.length}</strong> / {allProjects.length} 件實戰專案
          </span>
          <span>點擊專案展開詳情，點擊流程圖可開啟放大鏡縮放檢視</span>
        </div>
      </section>

      <div className="space-y-5">
        {visibleProjects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            theme={theme}
            defaultExpanded={targetHashProjectId === project.id}
            onCardOpen={onCardOpen}
            onCardClose={onCardClose}
            onExternalLinkClick={onExternalLinkClick}
            onOpenLightbox={onOpenLightbox}
          />
        ))}
      </div>
    </div>
  );
}
