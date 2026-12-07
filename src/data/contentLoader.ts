import experienceRaw from '../../content/experience.json';
import knowledgeRaw from '../../content/knowledge.json';
import profileRaw from '../../content/profile.json';
import type {
  ExperienceContent,
  KnowledgeContent,
  ProfileContent,
  ProjectCategory,
  ProjectItem,
} from '../types/content';

// 自動載入 content/projects/*.json，日後 M4 補入剩餘 8 件專案無需更動程式碼
const projectModules = import.meta.glob<{ default: ProjectItem }>(
  '../../content/projects/*.json',
  { eager: true },
);

export const profileContent = profileRaw as ProfileContent;
export const experienceContent = experienceRaw as ExperienceContent;
export const knowledgeContent = knowledgeRaw as KnowledgeContent;

export const allProjects: ProjectItem[] = Object.values(projectModules)
  .map((mod) => mod.default)
  .sort((a, b) => a.order - b.order);

export const featuredProjects: ProjectItem[] = profileContent.featuredProjectIds
  .map((id) => allProjects.find((item) => item.id === id))
  .filter((item): item is ProjectItem => Boolean(item));

export const PROJECT_FILTERS: Array<{ id: ProjectCategory; label: string }> = [
  { id: 'all', label: '全部' },
  { id: 'architecture', label: '底層架構與效能' },
  { id: 'ai-tooling', label: 'AI 輔助與工具鏈' },
  { id: 'management', label: '團隊管理與製作' },
  { id: 'simulation', label: '模擬與體感跨界' },
];

/** 依職缺視角篩選專案清單（純函式，便於單元測試驗證） */
export function filterProjectsByCategory(
  projects: ProjectItem[],
  category: ProjectCategory,
): ProjectItem[] {
  if (category === 'all') return projects;
  return projects.filter((project) => project.categories.includes(category));
}
