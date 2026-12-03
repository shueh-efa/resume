import type { ThemeMode } from '../hooks/useTheme';
import { MoonIcon, SunIcon } from './SketchIcons';

interface ThemeToggleProps {
  theme: ThemeMode;
  onToggle: () => void;
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? '切換為淺色方格紙模式' : '切換為深色筆記黑板模式'}
      title={isDark ? '切換為淺色方格紙模式' : '切換為深色筆記黑板模式'}
      className="sketch-card-interactive inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer select-none"
    >
      {isDark ? <SunIcon className="w-4 h-4 text-amber-300" /> : <MoonIcon className="w-4 h-4 text-slate-700" />}
      <span>{isDark ? '淺色紙' : '深色板'}</span>
    </button>
  );
}
