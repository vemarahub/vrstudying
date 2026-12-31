import type { Visual } from "@vrstudying/engine";

function Base10({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-3" aria-label={`${tens} tientallen en ${ones} eenheden`}>
      {Array.from({ length: tens }, (_, i) => (
        <div key={i} className="flex flex-col gap-px rounded bg-blue-200 p-0.5">
          {Array.from({ length: 10 }, (_, j) => (
            <span key={j} className="block h-2 w-5 rounded-sm bg-blue-500" />
          ))}
        </div>
      ))}
      <div className="flex max-w-24 flex-wrap gap-1">
        {Array.from({ length: ones }, (_, i) => (
          <span key={i} className="block h-4 w-4 rounded-sm bg-amber-400" />
        ))}
      </div>
    </div>
  );
}

function Emojis({ emoji, count, perGroup }: { emoji: string; count: number; perGroup?: number }) {
  const n = Math.min(count, 60);
  if (!perGroup || perGroup < 1) {
    return <div className="flex flex-wrap justify-center gap-1 text-2xl">{Array.from({ length: n }, (_, i) => <span key={i}>{emoji}</span>)}</div>;
  }
  const groups = Math.ceil(n / perGroup);
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {Array.from({ length: groups }, (_, g) => (
        <div key={g} className="flex flex-wrap justify-center gap-0.5 rounded-xl border-2 border-dashed border-slate-300 bg-white/70 px-2 py-1 text-xl" style={{ maxWidth: 110 }}>
          {Array.from({ length: Math.min(perGroup, n - g * perGroup) }, (_, i) => <span key={i}>{emoji}</span>)}
        </div>
      ))}
    </div>
  );
}

function Clock({ hour, minute }: { hour: number; minute: number }) {
  const size = 150, c = size / 2, r = c - 8;
  const pt = (deg: number, len: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [c + len * Math.cos(a), c + len * Math.sin(a)];
  };
  const [hx, hy] = pt(((hour % 12) + minute / 60) * 30, r * 0.5);
  const [mx, my] = pt(minute * 6, r * 0.78);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label="Een klok">
      <circle cx={c} cy={c} r={r} fill="#fff" stroke="#64748b" strokeWidth="3" />
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = pt((i + 1) * 30, r * 0.82);
        return <text key={i} x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#334155">{i + 1}</text>;
      })}
      <line x1={c} y1={c} x2={hx} y2={hy} stroke="#1e293b" strokeWidth="5" strokeLinecap="round" />
      <line x1={c} y1={c} x2={mx} y2={my} stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />
      <circle cx={c} cy={c} r="4" fill="#1e293b" />
    </svg>
  );
}

function NumberLine({ min, max, step, marks = [] }: { min: number; max: number; step: number; marks?: number[] }) {
  const w = 320, pad = 16, y = 30;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (w - pad * 2);
  const ticks: number[] = [];
  for (let v = min; v <= max; v += step) ticks.push(v);
  const labelEvery = ticks.length > 12 ? 5 : 1;
  return (
    <svg width={w} height={64} viewBox={`0 0 ${w} 64`} role="img" aria-label="Een getallenlijn">
      <line x1={pad} y1={y} x2={w - pad} y2={y} stroke="#64748b" strokeWidth="3" />
      {ticks.map((v, i) => (
        <g key={v}>
          <line x1={x(v)} y1={y - 6} x2={x(v)} y2={y + 6} stroke="#64748b" strokeWidth="2" />
          {(i % labelEvery === 0 || marks.includes(v)) && (
            <text x={x(v)} y={54} textAnchor="middle" fontSize="12" fill="#475569">{v}</text>
          )}
        </g>
      ))}
      {marks.map((m) => <circle key={m} cx={x(m)} cy={y} r="7" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />)}
    </svg>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <table className="mx-auto overflow-hidden rounded-xl border border-slate-300 bg-white text-lg">
      <thead className="bg-slate-100"><tr>{headers.map((h) => <th key={h} className="px-5 py-2 text-left">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-t border-slate-200">{r.map((c, j) => <td key={j} className="px-5 py-2">{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function QuestionVisual({ visual }: { visual?: Visual }) {
  if (!visual) return null;
  return (
    <div className="flex w-full justify-center rounded-2xl bg-slate-50 p-4">
      {visual.kind === "base10" && <Base10 {...visual} />}
      {visual.kind === "emojis" && <Emojis {...visual} />}
      {visual.kind === "clock" && <Clock {...visual} />}
      {visual.kind === "numberline" && <NumberLine {...visual} />}
      {visual.kind === "table" && <Table {...visual} />}
    </div>
  );
}
