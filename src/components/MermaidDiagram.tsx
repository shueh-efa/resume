import { useEffect, useId, useState } from 'react';
import type { ThemeMode } from '../hooks/useTheme';

interface MermaidDiagramProps {
  title: string;
  caption?: string;
  code: string;
  theme: ThemeMode;
}

/**
 * 純文字系統流程圖渲染器：
 * 採動態載入（lazy import）mermaid，不拖慢首頁初次載入速度，
 * 並隨深／淺色主題即時重新套用方案 F 配色。
 */
export function MermaidDiagram({ title, caption, code, theme }: MermaidDiagramProps) {
  const uniqueId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svgMarkup, setSvgMarkup] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  useEffect(() => {
    let cancelled = false;

    async function renderChart() {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: theme === 'dark' ? 'dark' : 'neutral',
          fontFamily: "'Noto Sans TC', 'PingFang TC', 'Microsoft JhengHei', sans-serif",
          flowchart: {
            curve: 'basis',
            htmlLabels: true,
            padding: 14,
          },
        });

        const renderId = `mmd-${uniqueId}-${theme}-${Date.now()}`;
        const { svg } = await mermaid.render(renderId, code);
        if (!cancelled) {
          setSvgMarkup(svg);
          setErrorMsg('');
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : '流程圖渲染失敗');
        }
      }
    }

    renderChart();
    return () => {
      cancelled = true;
    };
  }, [code, theme, uniqueId]);

  return (
    <div
      className="rounded-xl border-2 p-4 space-y-2.5"
      style={{
        borderColor: 'var(--sketch-border)',
        backgroundColor: 'var(--paper-card-soft)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-mono-note font-semibold" style={{ color: 'var(--pen-blue)' }}>
          📐 系統流程圖｜{title}
        </span>
        <span className="text-[11px] font-mono-note" style={{ color: 'var(--ink-muted)' }}>
          Mermaid 即時繪製
        </span>
      </div>

      {errorMsg ? (
        <pre
          className="text-xs font-mono-note overflow-x-auto p-3 rounded-lg border"
          style={{
            borderColor: 'var(--sketch-border)',
            backgroundColor: 'var(--paper-card)',
            color: 'var(--ink-secondary)',
          }}
        >
          {code}
        </pre>
      ) : svgMarkup ? (
        <div
          className="overflow-x-auto rounded-lg p-3 border"
          style={{
            borderColor: 'var(--grid-line-major)',
            backgroundColor: 'var(--paper-card)',
          }}
          dangerouslySetInnerHTML={{ __html: svgMarkup }}
        />
      ) : (
        <div
          className="h-32 flex items-center justify-center text-xs font-mono-note rounded-lg"
          style={{ color: 'var(--ink-muted)', backgroundColor: 'var(--paper-card)' }}
        >
          載入系統流程圖中...
        </div>
      )}

      {caption && (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
          {caption}
        </p>
      )}
    </div>
  );
}
