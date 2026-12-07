import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

/** 手繪風維修看板插圖：四欄方格筆記本 ＋ 鋼筆 ＋ 齒輪 */
export function SketchNotebookIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* 筆記本背影 */}
      <rect x="20" y="18" width="84" height="76" rx="8" fill="var(--marker-yellow)" opacity="0.55" />
      {/* 筆記本主體 */}
      <path
        d="M16 14C34 12.8 78 13.5 96 14.2C99.5 14.3 101 16.5 101 20V86C101 89.5 99 91.5 95.5 91.8C76 92.6 34 92 16 91.4C12.5 91.2 11 89 11 85.5V20C11 16.5 12.8 14.2 16 14Z"
        fill="var(--paper-card)"
        stroke="var(--sketch-border)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* 左側裝訂線與孔洞 */}
      <path d="M24 15V91" stroke="var(--sketch-border)" strokeWidth="1.6" strokeDasharray="3 3" />
      <circle cx="17.5" cy="30" r="2.2" fill="var(--sketch-border)" />
      <circle cx="17.5" cy="53" r="2.2" fill="var(--sketch-border)" />
      <circle cx="17.5" cy="76" r="2.2" fill="var(--sketch-border)" />
      {/* 筆記本內的方格四欄草圖線條 */}
      <path d="M34 30H88" stroke="var(--pen-blue)" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M34 42H66" stroke="var(--sketch-border)" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
      <path d="M34 52H82" stroke="var(--sketch-border)" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      <rect
        x="34"
        y="61"
        width="24"
        height="18"
        rx="3"
        fill="var(--marker-green)"
        stroke="var(--sketch-border)"
        strokeWidth="1.8"
      />
      <path d="M64 66H86M64 74H79" stroke="var(--sketch-border)" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
      {/* 右下角手繪齒輪（代表系統施工中） */}
      <g transform="translate(88, 56)">
        <circle cx="22" cy="22" r="14" fill="var(--paper-card-soft)" stroke="var(--sketch-border)" strokeWidth="2.2" />
        <circle cx="22" cy="22" r="5.5" fill="var(--paper-bg)" stroke="var(--sketch-border)" strokeWidth="2" />
        <path
          d="M22 4V9M22 35V40M4 22H9M35 22H40M9.3 9.3L12.8 12.8M31.2 31.2L34.7 34.7M34.7 9.3L31.2 12.8M12.8 31.2L9.3 34.7"
          stroke="var(--sketch-border)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>
      {/* 右上角紅筆星號標記 */}
      <path
        d="M118 20L118 30M113 25L123 25M114.5 21.5L121.5 28.5M121.5 21.5L114.5 28.5"
        stroke="var(--pen-red)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function MoonIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

export function ExternalArrowIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M7 17L17 7" />
      <path d="M9 7h8v8" />
    </svg>
  );
}

/** 極輕量手繪紅筆星星塗鴉（用於重點標註） */
export function SketchStarDoodle({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" fill="none" className={className} aria-hidden="true">
      <path
        d="M14 3.2L16.3 10.6L24.2 10.4L17.9 15.1L20.3 23.1L13.8 18.2L7.3 22.8L9.9 15.2L3.8 10.2L11.5 10.5L14 3.2Z"
        fill="var(--marker-yellow)"
        stroke="var(--pen-red)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 極輕量手繪鋼筆／麥克筆小插圖（用於 Hero 與頁首點綴） */
export function SketchPenDoodle({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 30L10.5 19.5L24.5 5.5C26 4 28.5 4 30 5.5C31.5 7 31.5 9.5 30 11L16 25L6 30Z"
        fill="var(--marker-yellow)"
        stroke="var(--sketch-border)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M21 9L26.5 14.5" stroke="var(--sketch-border)" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 30L11.5 28.5" stroke="var(--pen-blue)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

/** 極輕量手繪彎曲箭頭塗鴉 */
export function SketchCurvedArrow({ className = 'w-8 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 22" fill="none" className={className} aria-hidden="true">
      <path
        d="M3 16C12 5 26 4 38 11"
        stroke="var(--pen-red)"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M32 6.5L39.5 11.5L32.5 16.5"
        stroke="var(--pen-red)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PlatformIcon({ id, className = 'w-5 h-5' }: { id: string; className?: string }) {
  switch (id) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.72-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.89 1.56 2.34 1.11 2.91.85.09-.66.35-1.11.63-1.37-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.27 10.27 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="2.5" y="5" width="19" height="14" rx="4" />
          <path d="M10 9.5l5 2.5-5 2.5v-5z" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <path d="M8 11v5M8 8v.01M12 16v-5M12 13a2 2 0 0 1 4 0v3" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 6h16v12H4z" />
          <path d="M8 10h8M8 14h5" />
        </svg>
      );
  }
}
