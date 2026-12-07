import {
  allProjects,
  experienceContent,
  knowledgeContent,
  profileContent,
} from '../data/contentLoader';
import type { SiteConfig } from '../types/siteConfig';

interface PrintableResumeProps {
  config: SiteConfig;
}

/**
 * 專用 A4 白底黑字列印履歷元件（@media print 時顯示，平日隱藏）：
 * 直接讀取最新 content/ 資料，確保改一次設定檔即可同步更新網頁與列印 PDF。
 */
export function PrintableResume({ config }: PrintableResumeProps) {
  const enabledLinks = config.externalLinks.filter((item) => item.enabled && item.url.trim().length > 0);

  return (
    <div className="print-only text-[#111827] bg-white text-[11px] leading-[1.55] space-y-4">
      {/* 頁首：姓名、定位與線上本體網址 */}
      <header className="border-b-2 border-[#111827] pb-2.5">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-[20px] font-extrabold tracking-tight">
            {config.site.ownerNameZh} ({config.site.ownerNameEn} / {config.site.ownerAlias})
          </h1>
          <span className="text-[10px] font-mono-note text-[#374151]">
            線上互動完整版：https://shueh-efa.github.io/resume/
          </span>
        </div>
        <p className="text-[12px] font-bold mt-1">{profileContent.headline}</p>
        <p className="text-[10.5px] text-[#374151] mt-1">{profileContent.subHeadline}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-[10px] text-[#1f2937]">
          {profileContent.quickFacts.map((fact) => (
            <span key={fact.label}>
              <strong>{fact.label}：</strong>
              {fact.value}
            </span>
          ))}
        </div>
        {enabledLinks.length > 0 && (
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-1.5 text-[9.5px] text-[#374151]">
            {enabledLinks.map((link) => (
              <span key={link.id}>
                <strong>{link.label}：</strong>
                {link.url}
              </span>
            ))}
          </div>
        )}
      </header>

      {/* 四大核心能力 */}
      <section className="space-y-1.5">
        <h2 className="text-[13px] font-extrabold border-b border-[#9ca3af] pb-0.5">
          一、四大核心能力
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {profileContent.competencies.map((comp) => (
            <div key={comp.id} className="print-avoid-break border border-[#d1d5db] rounded p-2">
              <div className="font-bold text-[11px]">{comp.title}</div>
              <ul className="list-disc pl-4 mt-1 space-y-0.5 text-[10px] text-[#1f2937]">
                {comp.points.slice(0, 2).map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 首波精選代表作 */}
      <section className="space-y-2">
        <h2 className="text-[13px] font-extrabold border-b border-[#9ca3af] pb-0.5">
          二、精選專案實戰摘要
        </h2>
        <div className="space-y-2.5">
          {allProjects.map((project) => (
            <div key={project.id} className="print-avoid-break border-l-2 border-[#111827] pl-2.5 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-bold text-[11.5px]">
                  {project.company}｜{project.title}
                </div>
                <span className="text-[10px] font-mono-note text-[#4b5563] shrink-0">
                  {project.period}
                </span>
              </div>
              <div className="text-[10px] text-[#374151]">
                <strong>定位：</strong>
                {project.productType}　｜　<strong>角色：</strong>
                {project.role}
              </div>
              <div className="flex flex-wrap gap-2 text-[10px]">
                {project.impactBadges.map((b) => (
                  <span key={b.label} className="border border-[#9ca3af] rounded px-1.5 py-0.5">
                    <strong>{b.label}：</strong>
                    {b.before} → {b.after}
                  </span>
                ))}
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-[#1f2937]">
                {project.layer2.coreHighlights.slice(0, 3).map((hl, idx) => (
                  <li key={idx}>{hl}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 職涯經歷與領導力 */}
      <section className="space-y-2">
        <h2 className="text-[13px] font-extrabold border-b border-[#9ca3af] pb-0.5">
          三、完整職涯經歷（2007 – 2026）
        </h2>
        <div className="space-y-2">
          {experienceContent.roles.map((role) => (
            <div key={role.id} className="print-avoid-break space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <div className="font-bold text-[11px]">
                  {role.company} — {role.title}
                </div>
                <span className="text-[10px] font-mono-note text-[#4b5563] shrink-0">
                  {role.period} ({role.duration})
                </span>
              </div>
              <ul className="list-disc pl-4 space-y-0.5 text-[10px] text-[#1f2937]">
                {role.highlights.map((hl, idx) => (
                  <li key={idx}>{hl}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* 學歷與知識輸出 */}
      <section className="print-avoid-break grid grid-cols-2 gap-3 pt-1">
        <div className="space-y-1">
          <h2 className="text-[12px] font-extrabold border-b border-[#9ca3af] pb-0.5">
            四、學歷背景
          </h2>
          {experienceContent.education.map((edu) => (
            <div key={edu.school} className="text-[10px]">
              <strong>{edu.school}</strong>｜{edu.degree}（{edu.period}）
              <div className="text-[#4b5563]">{edu.focus}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <h2 className="text-[12px] font-extrabold border-b border-[#9ca3af] pb-0.5">
            五、技術分享與知識筆記
          </h2>
          <p className="text-[10px] text-[#1f2937]">{knowledgeContent.intro.description}</p>
          <p className="text-[9.5px] text-[#4b5563] pt-0.5">
            ※ 欲檢視完整手繪方格筆記原圖、Mermaid 系統流程圖或站內私下聯繫，請開啟線上版：https://shueh-efa.github.io/resume/
          </p>
        </div>
      </section>
    </div>
  );
}
