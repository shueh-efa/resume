import { useEffect, useState } from 'react';

export interface LightboxImage {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
}

interface LightboxModalProps {
  image: LightboxImage | null;
  onClose: () => void;
}

/** 全螢幕高清燈箱放大元件：支援 Esc 關閉、背景點擊關閉與 1x / 1.75x 縮放檢視 */
export function LightboxModal({ image, onClose }: LightboxModalProps) {
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setZoomed(false);
  }, [image?.src]);

  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [image, onClose]);

  if (!image) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.title ?? image.alt}
      className="fixed inset-0 z-50 flex flex-col bg-black/82 backdrop-blur-xs p-3 sm:p-6 no-print"
      onClick={onClose}
    >
      <div
        className="mx-auto w-full max-w-6xl flex items-center justify-between gap-3 pb-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          {image.title && <p className="font-bold text-sm sm:text-base truncate">{image.title}</p>}
          {image.caption && <p className="text-xs text-slate-300 truncate">{image.caption}</p>}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setZoomed((prev) => !prev)}
            className="px-3 py-1.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-mono-note cursor-pointer"
          >
            {zoomed ? '縮小符合畫面' : '放大檢視細節'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉燈箱"
            className="px-3 py-1.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            ✕ 關閉 (Esc)
          </button>
        </div>
      </div>

      <div
        className="flex-1 overflow-auto flex items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={image.src}
          alt={image.alt}
          onClick={() => setZoomed((prev) => !prev)}
          className={`rounded-lg bg-white shadow-2xl transition-all duration-200 ${
            zoomed
              ? 'max-w-none w-[160%] sm:w-[140%] cursor-zoom-out'
              : 'max-h-[82vh] max-w-full object-contain cursor-zoom-in'
          }`}
        />
      </div>
    </div>
  );
}
