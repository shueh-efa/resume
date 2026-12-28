import { useEffect, useMemo, useRef, useState } from 'react';

export interface LightboxImage {
  /** 點陣圖片網址（與 svgMarkup 二選一） */
  src?: string;
  /** Mermaid 等純向量 SVG 標記（與 src 二選一，支援無損放大檢視大範圍） */
  svgMarkup?: string;
  alt: string;
  title?: string;
  caption?: string;
}

interface LightboxModalProps {
  image: LightboxImage | null;
  onClose: () => void;
}

const MIN_ZOOM = 50;
const MAX_ZOOM = 300;
const ZOOM_STEP = 25;

/** 從 SVG viewBox 解析原始幾何寬度，作為 100% 基準放大尺寸 */
function extractSvgBaseWidth(svgMarkup: string): number {
  const vbMatch = /viewBox=["']\s*([-\d.]+)\s+([-\d.]+)\s+([\d.]+)\s+([\d.]+)\s*["']/i.exec(
    svgMarkup,
  );
  if (vbMatch) {
    const parsed = Number(vbMatch[3]);
    if (Number.isFinite(parsed) && parsed > 0) {
      // 讓較小的流程圖在燈箱 100% 時也有足夠舒適的閱讀寬度
      return Math.max(Math.round(parsed * 1.15), 920);
    }
  }
  return 1040;
}

function clampZoom(val: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, val));
}

/**
 * 全螢幕高清燈箱與放大鏡子畫面：
 * - 同時支援點陣圖片（手繪筆記／截圖）與 Mermaid 向量系統流程圖無損放大
 * - 提供放大鏡按鈕（- / + / 重置 100%）、縮放滑桿與鍵盤快捷鍵（不攔截 Ctrl + 滾輪，避免與瀏覽器網頁縮放互相疊加）
 * - 支援按住滑鼠左鍵拖曳平移畫布（Grab & Pan），方便瀏覽大範圍流程圖細節
 */
export function LightboxModal({ image, onClose }: LightboxModalProps) {
  const [zoom, setZoom] = useState<number>(100);
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    scrollLeft: 0,
    scrollTop: 0,
  });

  const isSvg = Boolean(image?.svgMarkup);

  const svgBaseWidth = useMemo(() => {
    if (!image?.svgMarkup) return 1040;
    return extractSvgBaseWidth(image.svgMarkup);
  }, [image?.svgMarkup]);

  useEffect(() => {
    // Mermaid 流程圖在子畫面預設給 125% 放大視野，點開就能比卡片內看得更大更清楚
    setZoom(image?.svgMarkup ? 125 : 100);
  }, [image]);

  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // 帶有 Ctrl / Cmd / Alt 的組合鍵（如瀏覽器 Ctrl + +/- 網頁縮放）一律交還瀏覽器，避免兩邊同時縮放
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((prev) => clampZoom(prev + ZOOM_STEP));
      } else if (e.key === '-' || e.key === '_') {
        setZoom((prev) => clampZoom(prev - ZOOM_STEP));
      } else if (e.key === '0') {
        setZoom(100);
      }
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

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !viewportRef.current) return;
    dragStateRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: viewportRef.current.scrollLeft,
      scrollTop: viewportRef.current.scrollTop,
    };
    setIsDragging(true);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state.active || !viewportRef.current) return;
    const dx = e.clientX - state.startX;
    const dy = e.clientY - state.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      state.moved = true;
    }
    viewportRef.current.scrollLeft = state.scrollLeft - dx;
    viewportRef.current.scrollTop = state.scrollTop - dy;
  };

  const stopDragging = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const scaledSvgWidth = Math.round((svgBaseWidth * zoom) / 100);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.title ?? image.alt}
      className="fixed inset-0 z-50 flex flex-col bg-black/85 backdrop-blur-xs p-3 sm:p-5 no-print"
      onClick={onClose}
    >
      {/* 頂部標題與放大鏡控制列 */}
      <div
        className="mx-auto w-full max-w-7xl flex flex-wrap items-center justify-between gap-3 pb-3 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0 flex-1">
          {image.title && (
            <p className="font-bold text-sm sm:text-base truncate">{image.title}</p>
          )}
          {image.caption && (
            <p className="text-xs text-slate-300 truncate mt-0.5">{image.caption}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          {/* 放大鏡縮放控制組 */}
          <div className="flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2 py-1">
            <button
              type="button"
              onClick={() => setZoom((prev) => clampZoom(prev - ZOOM_STEP))}
              disabled={zoom <= MIN_ZOOM}
              aria-label="縮小畫面"
              title="縮小 (-)"
              className="px-2 py-0.5 rounded hover:bg-white/20 disabled:opacity-40 text-xs font-mono-note font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              🔍−
            </button>

            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={ZOOM_STEP}
              value={zoom}
              onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
              aria-label="縮放比例滑桿"
              className="hidden sm:block w-24 accent-amber-300 cursor-pointer"
            />

            <button
              type="button"
              onClick={() => setZoom(100)}
              title="點擊重置為 100%"
              className="min-w-[52px] px-1.5 py-0.5 rounded hover:bg-white/20 text-xs font-mono-note font-semibold text-center cursor-pointer"
            >
              {zoom}%
            </button>

            <button
              type="button"
              onClick={() => setZoom((prev) => clampZoom(prev + ZOOM_STEP))}
              disabled={zoom >= MAX_ZOOM}
              aria-label="放大畫面"
              title="放大 (+)"
              className="px-2 py-0.5 rounded hover:bg-white/20 disabled:opacity-40 text-xs font-mono-note font-bold cursor-pointer disabled:cursor-not-allowed"
            >
              🔍＋
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="關閉放大視窗"
            className="px-3 py-1.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer"
          >
            ✕ 關閉 (Esc)
          </button>
        </div>
      </div>

      {/* 可捲動與按住拖曳平移的大範圍檢視畫布（以 w-max + m-auto 避免 Flexbox 置中裁切左／上邊界） */}
      <div
        ref={viewportRef}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDragging}
        onMouseLeave={stopDragging}
        onClick={(e) => e.stopPropagation()}
        className={`mx-auto w-full max-w-7xl flex-1 overflow-auto rounded-xl border border-white/15 bg-black/40 select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="w-max min-w-full min-h-full flex p-4 sm:p-6">
          {isSvg && image.svgMarkup ? (
            <div
              style={{
                width: `${scaledSvgWidth}px`,
                backgroundColor: 'var(--paper-card)',
                borderColor: 'var(--sketch-border)',
              }}
              className="m-auto shrink-0 rounded-xl border-2 p-5 sm:p-8 shadow-2xl transition-[width] duration-150 [&_svg]:!max-w-none [&_svg]:!w-full [&_svg]:!h-auto"
              dangerouslySetInnerHTML={{ __html: image.svgMarkup }}
            />
          ) : image.src ? (
            <img
              src={image.src}
              alt={image.alt}
              draggable={false}
              onClick={() => {
                if (!dragStateRef.current.moved) {
                  setZoom((prev) => (prev === 100 ? 175 : 100));
                }
              }}
              style={
                zoom === 100
                  ? undefined
                  : {
                      width: `${Math.round((960 * zoom) / 100)}px`,
                      maxWidth: 'none',
                      maxHeight: 'none',
                    }
              }
              className={`m-auto shrink-0 rounded-lg bg-white shadow-2xl transition-all duration-150 ${
                zoom === 100 ? 'max-h-[78vh] max-w-full object-contain' : ''
              }`}
            />
          ) : null}
        </div>
      </div>

      {/* 底部操作提示 */}
      <div
        className="mx-auto w-full max-w-7xl pt-2 text-center text-[11px] text-slate-300/85 font-mono-note"
        onClick={(e) => e.stopPropagation()}
      >
        快捷鍵：<kbd>+</kbd> 放大　<kbd>−</kbd> 縮小　<kbd>0</kbd> 重置 100%　<kbd>Esc</kbd> 關閉　｜　放大後可按住畫面拖曳平移
      </div>
    </div>
  );
}
