export type RouteKey = 'home' | 'projects' | 'experience' | 'knowledge' | 'contact';

export type ProjectCategory =
  | 'all'
  | 'architecture'
  | 'ai-tooling'
  | 'management'
  | 'simulation';

export interface QuickFact {
  label: string;
  value: string;
}

export interface CompetencyItem {
  id: string;
  title: string;
  tag: string;
  summary: string;
  points: string[];
}

export interface ProfileContent {
  headline: string;
  subHeadline: string;
  quickFacts: QuickFact[];
  philosophy: {
    quote: string;
    detail: string;
  };
  featuredProjectIds: string[];
  competencies: CompetencyItem[];
  careerGoals: string;
}

export interface ImpactBadge {
  label: string;
  before: string;
  after: string;
}

export interface ProjectComparison {
  item: string;
  before: string;
  after: string;
}

export interface ArchitectureNote {
  title: string;
  detail: string;
}

export interface ProjectMediaItem {
  type: 'image' | 'video';
  src: string;
  alt: string;
  caption?: string;
}

export interface ProjectExternalLink {
  label: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  order: number;
  featured: boolean;
  company: string;
  productType: string;
  title: string;
  period: string;
  status: string;
  role: string;
  categories: Exclude<ProjectCategory, 'all'>[];
  techStack: string[];
  impactBadges: ImpactBadge[];
  layer1Summary: string;
  layer2: {
    painPoint: string;
    comparisons: ProjectComparison[];
    coreHighlights: string[];
  };
  layer3: {
    architectureNotes: ArchitectureNote[];
  };
  media?: ProjectMediaItem[];
  mermaidDiagram?: {
    title: string;
    caption: string;
    code: string;
  };
  externalLinks: ProjectExternalLink[];
}

export interface LeadershipHighlight {
  title: string;
  metric: string;
  detail: string;
}

export interface ExperienceRole {
  id: string;
  period: string;
  duration: string;
  /** 起算年月（格式 YYYY-MM），供在職年資與管理年資自動計算 */
  startDate: string;
  /** 結束年月（格式 YYYY-MM）；若仍在職則設為 null，系統自動取造訪當天年月計算 */
  endDate: string | null;
  /** 是否為目前在職中之職務 */
  isCurrent: boolean;
  /** 此職務是否擔任團隊管理職（帶人角色） */
  isManagement: boolean;
  /** 若於任職中段才開始帶隊（例如鈊象後期專案），可單獨指定管理起算年月（YYYY-MM） */
  managementStartDate?: string;
  company: string;
  title: string;
  location: string;
  domainTag: string;
  teamScope: string;
  highlights: string[];
  links: ProjectExternalLink[];
}

export interface EducationItem {
  school: string;
  degree: string;
  period: string;
  focus: string;
}

export interface ExperienceContent {
  timelineSummary: string;
  leadershipHighlights: LeadershipHighlight[];
  roles: ExperienceRole[];
  education: EducationItem[];
}

export interface HandDrawnNote {
  id: string;
  title: string;
  source: string;
  image: string;
  alt: string;
  tags: string[];
  summary: string;
  postUrl: string;
}

export interface TechSharingItem {
  id: string;
  category: string;
  title: string;
  summary: string;
  links: ProjectExternalLink[];
}

export interface KnowledgeContent {
  intro: {
    headline: string;
    description: string;
  };
  methodSteps: Array<{
    step: string;
    title: string;
    detail: string;
  }>;
  handDrawnNotes: HandDrawnNote[];
  techSharing: TechSharingItem[];
}
