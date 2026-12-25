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
import {
  calculateTenureSummary,
  hydrateExperienceWithTenure,
  hydrateProfileWithTenure,
} from '../utils/tenureCalculator';

// 自動載入 content/projects/*.json，新增或調整專案檔無需更動程式碼
const projectModules = import.meta.glob<{ default: ProjectItem }>(
  '../../content/projects/*.json',
  { eager: true },
);

const rawExperience = experienceRaw as ExperienceContent;
const rawProfile = profileRaw as ProfileContent;

// 依據在職狀態與是否擔任管理人，以造訪當天台灣日期動態計算最新管理年資與時間軸終點年份
export const tenureSummary = calculateTenureSummary(rawExperience.roles);

export const profileContent: ProfileContent = hydrateProfileWithTenure(rawProfile, tenureSummary);
export const experienceContent: ExperienceContent = hydrateExperienceWithTenure(
  rawExperience,
  tenureSummary,
);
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
