import type { ExperienceContent, ExperienceRole, ProfileContent } from '../types/content';
import type { SiteConfig } from '../types/siteConfig';

export interface YearMonth {
  year: number;
  month: number;
}

export interface TenureSummary {
  /** 去重後累計團隊管理總月數 */
  managementMonths: number;
  /** 團隊管理年數（向下取整，例如 114 個月 => 9，顯示為 9+ 年） */
  managementYears: number;
  /** 最新一筆履歷是否同時「在職中」且「擔任管理人」 */
  latestIsActiveManager: boolean;
  /** 時間軸終點年份（若有在職履歷則取當天台灣年份，否則取最晚結束年份） */
  activeEndYear: number;
}

/** 取得造訪當下之台灣時區（Asia/Taipei）年月，避免跨時區跨年邊界誤差 */
export function getTaiwanYearMonth(now: Date = new Date()): YearMonth {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Taipei',
      year: 'numeric',
      month: '2-digit',
    });
    const formatted = formatter.format(now); // e.g. "2026-12" or "2026-12-21"
    const match = /^(\d{4})-(\d{2})/.exec(formatted);
    if (match) {
      return { year: Number(match[1]), month: Number(match[2]) };
    }
  } catch {
    // 環境不支援指定時區時退回本地年月
  }
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/** 解析 "YYYY-MM" 字串為年月結構 */
export function parseYearMonth(ym: string): YearMonth | null {
  const match = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) return null;
  return { year, month };
}

/** 展開起訖年月（含首尾月份）之所有 "YYYY-MM" 字串清單 */
function expandYearMonthRange(start: YearMonth, end: YearMonth): string[] {
  const startTotal = start.year * 12 + (start.month - 1);
  const endTotal = end.year * 12 + (end.month - 1);
  if (endTotal < startTotal) return [];

  const result: string[] = [];
  for (let current = startTotal; current <= endTotal; current += 1) {
    const y = Math.floor(current / 12);
    const m = (current % 12) + 1;
    result.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return result;
}

/**
 * 依據職涯清單與當天日期自動計算管理年資與在職狀態：
 * - 自動判定在職職務（isCurrent || endDate === null）：若該職同時 isManagement === true，即以當天年月持續累加管理年資
 * - 若未來最新一筆在職職務非管理職（isManagement === false），管理年資自動停在既有管理月數，不誤加
 * - 以月份集合（Set）去重，避免跨公司同月份交接（如 2015-04）重複計算
 */
export function calculateTenureSummary(
  roles: ExperienceRole[],
  now: Date = new Date(),
): TenureSummary {
  const todayYm = getTaiwanYearMonth(now);
  const managementMonthSet = new Set<string>();
  let maxEndYear = todayYm.year;
  let hasCurrentRole = false;

  const latestRole = roles[0];
  const latestIsActiveManager = Boolean(
    latestRole && (latestRole.isCurrent || latestRole.endDate === null) && latestRole.isManagement,
  );

  for (const role of roles) {
    const isActive = role.isCurrent || role.endDate === null;
    if (isActive) {
      hasCurrentRole = true;
    }

    const endYm = isActive
      ? todayYm
      : (role.endDate ? parseYearMonth(role.endDate) : null) ?? todayYm;

    if (!hasCurrentRole && endYm.year > maxEndYear) {
      maxEndYear = endYm.year;
    }

    if (!role.isManagement) continue;

    const mgmtStartRaw = role.managementStartDate ?? role.startDate;
    const startYm = parseYearMonth(mgmtStartRaw);
    if (!startYm) continue;

    for (const key of expandYearMonthRange(startYm, endYm)) {
      managementMonthSet.add(key);
    }
  }

  if (!hasCurrentRole && roles.length > 0) {
    const parsedEnds = roles
      .map((r) => (r.endDate ? parseYearMonth(r.endDate)?.year ?? 0 : 0))
      .filter((y) => y > 0);
    if (parsedEnds.length > 0) {
      maxEndYear = Math.max(...parsedEnds);
    }
  }

  const managementMonths = managementMonthSet.size;
  const managementYears = Math.floor(managementMonths / 12);

  return {
    managementMonths,
    managementYears,
    latestIsActiveManager,
    activeEndYear: hasCurrentRole ? todayYm.year : maxEndYear,
  };
}

/** 針對在職中之單一職務，以當天年月自動算出最新年資標籤（如 "6+ 年"） */
export function formatActiveRoleDuration(role: ExperienceRole, now: Date = new Date()): string {
  if (!role.isCurrent && role.endDate !== null) {
    return role.duration;
  }
  const startYm = parseYearMonth(role.startDate);
  if (!startYm) return role.duration;

  const todayYm = getTaiwanYearMonth(now);
  const months = expandYearMonthRange(startYm, todayYm).length;
  if (months <= 0) return role.duration;

  const years = Math.floor(months / 12);
  if (years >= 1) {
    return `${years}+ 年`;
  }
  return `${months} 個月`;
}

/** 將字串中的 {{managementYears}} 與 {{currentYear}} 替換為當天動態計算值 */
export function applyTenureTokens(text: string, summary: TenureSummary): string {
  return text
    .replace(/\{\{managementYears\}\}/g, String(summary.managementYears))
    .replace(/\{\{currentYear\}\}/g, String(summary.activeEndYear));
}

/** 套用動態年資標記至個人首頁資料 */
export function hydrateProfileWithTenure(
  profile: ProfileContent,
  summary: TenureSummary,
): ProfileContent {
  return {
    ...profile,
    headline: applyTenureTokens(profile.headline, summary),
    subHeadline: applyTenureTokens(profile.subHeadline, summary),
    quickFacts: profile.quickFacts.map((item) => ({
      ...item,
      value: applyTenureTokens(item.value, summary),
    })),
  };
}

/** 套用動態年資標記與在職最新年資至經歷頁資料 */
export function hydrateExperienceWithTenure(
  experience: ExperienceContent,
  summary: TenureSummary,
  now: Date = new Date(),
): ExperienceContent {
  return {
    ...experience,
    timelineSummary: applyTenureTokens(experience.timelineSummary, summary),
    roles: experience.roles.map((role) => ({
      ...role,
      duration: formatActiveRoleDuration(role, now),
    })),
  };
}

/** 套用動態年資標記至網站全域設定（含維修看板副標與描述） */
export function hydrateSiteConfigWithTenure(
  config: SiteConfig,
  summary: TenureSummary,
): SiteConfig {
  return {
    ...config,
    site: {
      ...config.site,
      description: applyTenureTokens(config.site.description, summary),
      subHeadline: applyTenureTokens(config.site.subHeadline, summary),
    },
  };
}
