import type { LightboxImage } from '../components/LightboxModal';
import { ExternalArrowIcon } from '../components/SketchIcons';
import { knowledgeContent } from '../data/contentLoader';

interface KnowledgePageProps {
  onOpenLightbox: (img: LightboxImage) => void;
  onExternalLinkClick: (linkId: string) => void;
}

export function KnowledgePage({ onOpenLightbox, onExternalLinkClick }: KnowledgePageProps) {
  return (
    <div className="space-y-8">
      {/* 知識工程與方格筆記方法論 */}
      <section className="sketch-card p-5 sm:p-7 space-y-5">
        <div className="space-y-1.5">
          <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
            KNOWLEDGE OPS · 連續 8+ 年手繪方格筆記與技術內訓
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {knowledgeContent.intro.headline}
          </h1>
          <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {knowledgeContent.intro.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {knowledgeContent.methodSteps.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border-2 p-4 space-y-1.5"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <span className="text-xs font-mono-note font-bold" style={{ color: 'var(--pen-red)' }}>
                STEP {item.step}
              </span>
              <h2 className="text-sm sm:text-base font-extrabold">{item.title}</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4 張手繪方格筆記與心智圖藝廊（支援全螢幕高清燈箱） */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">
            <span className="marker-yellow">手繪方格筆記與心智圖代表作</span>
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
            點擊任一張手繪筆記即可彈出全螢幕高清燈箱放大檢視細節
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {knowledgeContent.handDrawnNotes.map((note) => (
            <article key={note.id} className="sketch-card overflow-hidden flex flex-col">
              <button
                type="button"
                onClick={() =>
                  onOpenLightbox({
                    src: note.image,
                    alt: note.alt,
                    title: note.title,
                    caption: note.source,
                  })
                }
                className="relative group overflow-hidden cursor-zoom-in border-b-2 text-left"
                style={{ borderColor: 'var(--sketch-border)' }}
              >
                <img
                  src={note.image}
                  alt={note.alt}
                  loading="lazy"
                  className="w-full h-56 sm:h-64 object-cover transition-transform duration-300 group-hover:scale-103"
                />
                <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-md text-[11px] font-mono-note font-semibold bg-black/75 text-white">
                  🔍 點擊高清放大
                </span>
              </button>

              <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 rounded text-[11px] font-mono-note"
                        style={{
                          backgroundColor: 'var(--paper-card-soft)',
                          color: 'var(--pen-blue)',
                        }}
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <h3 className="text-base font-extrabold leading-snug">{note.title}</h3>
                  <p className="text-xs font-mono-note" style={{ color: 'var(--ink-muted)' }}>
                    {note.source}
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {note.summary}
                  </p>
                </div>

                <a
                  href={note.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onExternalLinkClick(`note_${note.id}`)}
                  className="inline-flex items-center gap-1 text-xs font-bold underline underline-offset-4 pt-1"
                  style={{ color: 'var(--pen-blue)' }}
                >
                  前往「薛習一定發文」原貼文
                  <ExternalArrowIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* 公開技術分享與團隊讀書會實績 */}
      <section className="sketch-card p-5 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold tracking-tight">
            <span className="marker-green">公開技術內訓與讀書會紀錄</span>
          </h2>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--ink-muted)' }}>
            連續 6 年以上於團隊內錄製教學影片並撰寫公開講義，涵蓋效能調優、重構、跨職能 Git 規範與 AI 轉訓
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {knowledgeContent.techSharing.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border-2 p-4 flex flex-col justify-between gap-3"
              style={{
                borderColor: 'var(--sketch-border)',
                backgroundColor: 'var(--paper-card-soft)',
              }}
            >
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
                  {item.category}
                </span>
                <h3 className="text-sm sm:text-base font-extrabold">{item.title}</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {item.summary}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {item.links.map((link) => (
                  <a
                    key={link.url}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onExternalLinkClick(`share_${item.id}`)}
                    className="sketch-pill inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold hover:opacity-80"
                    style={{ backgroundColor: 'var(--paper-card)' }}
                  >
                    {link.label}
                    <ExternalArrowIcon className="w-3 h-3" />
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
