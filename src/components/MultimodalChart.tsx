import { useState } from 'react';
import type { DailySeriesPoint } from '../types';

interface MultimodalChartProps {
  history: DailySeriesPoint[];
}

export default function MultimodalChart({ history }: MultimodalChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!history.length) return null;

  const width = 680;
  const height = 270;
  const padLeft = 44;
  const padRight = 44;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xAt = (i: number) => padLeft + (i / Math.max(1, history.length - 1)) * plotW;
  const ySaviAt = (val: number) => padTop + (1 - Math.max(0, Math.min(1, val))) * plotH;
  const yEnvAt = (val: number) => padTop + (1 - Math.max(0, Math.min(60, val)) / 60) * plotH;

  const saviPath = history
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${ySaviAt(p.savi).toFixed(1)}`)
    .join(' ');

  const saviArea =
    `${saviPath} L ${xAt(history.length - 1).toFixed(1)} ${(padTop + plotH).toFixed(1)} ` +
    `L ${xAt(0).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`;

  const moisturePath = history
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yEnvAt(p.soilMoisture30).toFixed(1)}`)
    .join(' ');

  const tempPath = history
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yEnvAt(p.tempMax).toFixed(1)}`)
    .join(' ');

  const activePoint = hoverIdx !== null ? history[hoverIdx] : history[history.length - 1];

  return (
    <div className="space-y-3" dir="ltr">
      {/* Legend + live readout */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4 font-semibold text-slate-700">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-emerald-700 inline-block" />
            SAVI (0–1)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-sky-600 inline-block border-b border-dashed border-sky-600" />
            Soil Moisture 30cm (%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-0.5 bg-amber-600 inline-block" />
            Max Temp (°C)
          </span>
        </div>

        <div className="font-mono text-[11px] text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md tabular-nums">
          {activePoint.label} · SAVI {activePoint.savi.toFixed(2)} · VWC {activePoint.soilMoisture30}% · {activePoint.tempMax}°C
          {activePoint.rainfall > 0 ? ` · +${activePoint.rainfall}mm` : ''}
        </div>
      </div>

      {/* SVG Dual-Axis Chart */}
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="14-day multimodal fusion trend chart"
          onMouseLeave={() => setHoverIdx(null)}
        >
          {/* Horizontal grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
            const y = padTop + (1 - frac) * plotH;
            const envVal = Math.round(frac * 60);
            return (
              <g key={frac}>
                <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeWidth={1} />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-emerald-800 text-[10px] font-mono"
                >
                  {frac.toFixed(2)}
                </text>
                <text
                  x={width - padRight + 8}
                  y={y + 4}
                  textAnchor="start"
                  className="fill-slate-500 text-[10px] font-mono"
                >
                  {envVal}
                </text>
              </g>
            );
          })}

          {/* Rainfall subtle bars */}
          {history.map((p, i) => {
            if (p.rainfall <= 0) return null;
            const barH = Math.min(plotH * 0.45, (p.rainfall / 25) * plotH * 0.45);
            return (
              <rect
                key={`rain-${p.label}`}
                x={xAt(i) - 6}
                y={padTop + plotH - barH}
                width={12}
                height={barH}
                rx={2}
                fill="rgba(14, 165, 233, 0.18)"
              />
            );
          })}

          {/* SAVI filled area & line */}
          <path d={saviArea} fill="rgba(4, 120, 87, 0.10)" />
          <path d={saviPath} fill="none" stroke="#047857" strokeWidth={2.75} strokeLinecap="round" strokeLinejoin="round" />

          {/* Soil Moisture line */}
          <path
            d={moisturePath}
            fill="none"
            stroke="#0284c7"
            strokeWidth={2.25}
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Temp line */}
          <path d={tempPath} fill="none" stroke="#d97706" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />

          {/* Hover vertical guide & points */}
          {history.map((p, i) => {
            const x = xAt(i);
            const isActive = hoverIdx === i;
            return (
              <g key={p.label}>
                {isActive && (
                  <line x1={x} y1={padTop} x2={x} y2={padTop + plotH} stroke="#94a3b8" strokeDasharray="3 3" />
                )}
                <circle
                  cx={x}
                  cy={ySaviAt(p.savi)}
                  r={isActive ? 5 : 2.5}
                  fill="#047857"
                  stroke="#ffffff"
                  strokeWidth={1.5}
                />
                <circle
                  cx={x}
                  cy={yEnvAt(p.soilMoisture30)}
                  r={isActive ? 4.5 : 2}
                  fill="#0284c7"
                  stroke="#ffffff"
                  strokeWidth={1}
                />
                {/* X-axis label */}
                {(i % 2 === 0 || i === history.length - 1) && (
                  <text
                    x={x}
                    y={height - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    {p.label}
                  </text>
                )}
                {/* Invisible hit target */}
                <rect
                  x={x - plotW / (history.length * 2)}
                  y={padTop}
                  width={plotW / history.length}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
