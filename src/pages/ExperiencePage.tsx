import { ExternalArrowIcon } from '../components/SketchIcons';
import { experienceContent } from '../data/contentLoader';

interface ExperiencePageProps {
  onExternalLinkClick: (linkId: string) => void;
}

export function ExperiencePage({ onExternalLinkClick }: ExperiencePageProps) {
  return (
    <div className="space-y-8">
      {/* 頂部導言與團隊領導力實績 */}
      <section className="sketch-card p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
            EXPERIENCE & LEADERSHIP · 2007 → 2026
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">職涯時間軸與團隊領導力</h1>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {experienceContent.timelineSummary}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {experienceContent.leadershipHighlights.map((item) => (
            <div
              key={item.title}
              className="rounded-xl border-2 p-4 space-y-1.5"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <div className="text-xs font-bold">{item.title}</div>
              <div className="text-sm font-extrabold">
                <span className="marker-yellow">{item.metric}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 垂直手繪職涯時間軸 */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">
          <span className="marker-green">完整職涯演進（由近至遠）</span>
        </h2>

        <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2.5 sm:before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-[var(--sketch-border)]">
          {experienceContent.roles.map((role, index) => (
            <article key={role.id} className="relative sketch-card p-5 sm:p-6 space-y-3.5">
              {/* 時間軸手繪圓點 */}
              <span
                className="absolute -left-[25px] sm:-left-[31px] top-6 w-4 h-4 rounded-full border-2"
                style={{
                  borderColor: 'var(--sketch-border)',
                  backgroundColor: index === 0 ? 'var(--marker-yellow)' : 'var(--paper-card)',
                }}
                aria-hidden="true"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="sketch-pill px-2.5 py-0.5 text-xs font-mono-note font-semibold"
                    style={{ backgroundColor: index === 0 ? 'var(--marker-yellow)' : 'var(--paper-card-soft)' }}
                  >
                    {role.period}
                  </span>
                  <span className="text-xs font-mono-note" style={{ color: 'var(--ink-muted)' }}>
                    ({role.duration})
                  </span>
                </div>
                <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
                  {role.domainTag}
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-extrabold leading-snug">{role.company}</h3>
                <p className="text-sm font-bold mt-0.5" style={{ color: 'var(--ink-secondary)' }}>
                  {role.title}　｜　<span className="font-normal text-xs">{role.location}</span>
                </p>
                <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
                  {role.teamScope}
                </p>
              </div>

              <ul className="space-y-2 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {role.highlights.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono-note text-xs mt-0.5 shrink-0" style={{ color: 'var(--pen-blue)' }}>
                      ▸
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              {role.links.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {role.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onExternalLinkClick(`exp_${role.id}`)}
                      className="sketch-pill inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold hover:opacity-80"
                      style={{ backgroundColor: 'var(--paper-card-soft)' }}
                    >
                      {link.label}
                      <ExternalArrowIcon className="w-3 h-3" />
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 學歷背景 */}
      <section className="sketch-card p-5 sm:p-7 space-y-4">
        <h2 className="text-xl font-extrabold tracking-tight">學歷背景</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {experienceContent.education.map((edu) => (
            <div
              key={edu.school}
              className="rounded-xl border-2 p-4 space-y-1"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <div className="text-xs font-mono-note" style={{ color: 'var(--pen-blue)' }}>
                {edu.period}
              </div>
              <div className="text-sm sm:text-base font-extrabold">{edu.school}</div>
              <div className="text-xs sm:text-sm font-semibold">{edu.degree}</div>
              <p className="text-xs leading-relaxed pt-1" style={{ color: 'var(--ink-secondary)' }}>
                {edu.focus}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
