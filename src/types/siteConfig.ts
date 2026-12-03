export type ExternalLinkCategory = 'job-platform' | 'tech-channel';

export interface ExternalLinkItem {
  id: '104' | 'cakeresume' | 'linkedin' | 'github' | 'youtube' | string;
  label: string;
  description: string;
  url: string;
  enabled: boolean;
  category: ExternalLinkCategory;
}

export interface SiteConfig {
  maintenanceMode: boolean;
  version: string;
  site: {
    title: string;
    description: string;
    ownerNameZh: string;
    ownerNameEn: string;
    ownerAlias: string;
    headline: string;
    subHeadline: string;
  };
  maintenance: {
    badge: string;
    title: string;
    description: string;
    nextMilestoneHint: string;
    updatedAt: string;
  };
  externalLinks: ExternalLinkItem[];
  tracking: {
    enabled: boolean;
    endpoint: string;
    idleTimeoutSec: number;
    quickBounceSec: number;
    minPageStaySec: number;
    minCardExpandSec: number;
  };
}
