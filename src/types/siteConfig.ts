export type ExternalLinkCategory = 'job-platform' | 'tech-channel';

export interface ExternalLinkItem {
  id: '104' | 'cakeresume' | 'linkedin' | 'github' | 'youtube' | 'facebook' | string;
  label: string;
  description: string;
  url: string;
  enabled: boolean;
  category: ExternalLinkCategory;
}

export interface TrackingThresholds {
  enabled: boolean;
  idleTimeoutSec: number;
  quickBounceSec: number;
  minPageStaySec: number;
  minCardExpandSec: number;
}

export interface SiteConfig {
  maintenanceMode: boolean;
  version: string;
  api: {
    baseUrl: string;
    turnstileSiteKey: string;
  };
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
  tracking: TrackingThresholds;
}

export interface RemoteLinkOverride {
  id: string;
  url: string;
  enabled: boolean;
}

export interface RemoteSiteConfigResponse {
  maintenanceMode: boolean | null;
  links: RemoteLinkOverride[];
  source: 'cloudflare-worker';
}
