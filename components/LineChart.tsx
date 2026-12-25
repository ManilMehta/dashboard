"use client";

import { useEffect, useRef, useState } from "react";
import { parseDay } from "@/lib/store";

type Point = { date: string; value: number };

/** Small responsive SVG line chart for daily values. */
export default function LineChart({
  points,
  unit,
  goal,
  height = 220,
  color = "#ffffff",
}: {
  points: Point[];
  unit: string;
  goal?: number;
  height?: number;
  color?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);

  if (points.length === 0) {
    return (
      <div ref={ref} style={{ height, display: "grid", placeItems: "center" }} className="dim">
        Log your first entry to see the graph.
      </div>
    );
  }

  const pad = { l: 44, r: 14, t: 14, b: 28 };
  const iw = Math.max(10, w - pad.l - pad.r);
  const ih = height - pad.t - pad.b;
  const t0 = parseDay(points[0].date).getTime();
  const t1 = parseDay(points[points.length - 1].date).getTime();
  const span = Math.max(t1 - t0, 864e5);
  const vals = points.map((p) => p.value).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  const padV = Math.max((hi - lo) * 0.15, 0.5);
  lo -= padV;
  hi += padV;

  const x = (d: string) =>
    points.length === 1 ? pad.l + iw / 2 : pad.l + ((parseDay(d).getTime() - t0) / span) * iw;
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * ih;

  const path = points.map((p, i) => `${i ? "L" : "M"}${x(p.date).toFixed(1)},${y(p.value).toFixed(1)}`).join("");
  const area = `${path}L${x(points[points.length - 1].date)},${pad.t + ih}L${x(points[0].date)},${pad.t + ih}Z`;

  const ticks = 4;
  const yTicks = Array.from({ length: ticks + 1 }, (_, i) => lo + ((hi - lo) * i) / ticks);
  const fmtDate = (d: string) =>
    parseDay(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const xLabels = points.length === 1 ? [points[0]] : [points[0], points[Math.floor(points.length / 2)], points[points.length - 1]];

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    // rect is in screen pixels; convert to the chart's own pixels (the app may be zoomed)
    const mx = (e.clientX - rect.left) * (w / rect.width);
    let best = 0;
    let bd = Infinity;
    points.forEach((p, i) => {
      const d = Math.abs(x(p.date) - mx);
      if (d < bd) { bd = d; best = i; }
    });
    setHover(best);
  };

  const hp = hover != null ? points[hover] : null;

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <svg
        width={w}
        height={height}
        onPointerMove={onMove}
        onPointerLeave={() => setHover(null)}
        style={{ display: "block", touchAction: "pan-y" }}
        role="img"
        aria-label={`Chart of ${points.length} entries`}
      >
        <defs>
          <linearGradient id={`fill-${color.slice(1)}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.18" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {yTicks.map((v, i) => (
          <g key={i}>
            <line x1={pad.l} x2={pad.l + iw} y1={y(v)} y2={y(v)} stroke="#262626" />
            <text x={pad.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#8c8c8c">
              {v.toFixed(1)}
            </text>
          </g>
        ))}
        {goal != null && (
          <g>
            <line x1={pad.l} x2={pad.l + iw} y1={y(goal)} y2={y(goal)} stroke="#ffffff" strokeDasharray="5 5" />
            <text x={pad.l + iw} y={y(goal) - 6} textAnchor="end" fontSize="11" fill="#ffffff">
              Goal {goal}
              {unit}
            </text>
          </g>
        )}
        <path d={area} fill={`url(#fill-${color.slice(1)})`} />
        <path d={path} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="miter" strokeLinecap="square" />
        {points.map((p, i) => (
          <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={hover === i ? 5 : points.length > 40 ? 0 : 3} fill="#000" stroke={color} strokeWidth="1.5" />
        ))}
        {xLabels.map((p, i) => (
          <text
            key={i}
            x={x(p.date)}
            y={height - 8}
            fontSize="11"
            fill="#8c8c8c"
            textAnchor={points.length === 1 ? "middle" : i === 0 ? "start" : i === xLabels.length - 1 ? "end" : "middle"}
          >
            {fmtDate(p.date)}
          </text>
        ))}
        {hp && <line x1={x(hp.date)} x2={x(hp.date)} y1={pad.t} y2={pad.t + ih} stroke="rgba(255,255,255,.25)" />}
      </svg>
      {hp && (
        <div
          style={{
            position: "absolute",
            top: 0,
            left: Math.min(Math.max(x(hp.date) - 60, 0), w - 120),
            width: 120,
            textAlign: "center",
            background: "#000",
            border: "1px solid var(--edge)",
            borderRadius: 0,
            padding: "4px 8px",
            fontSize: 13,
            pointerEvents: "none",
          }}
        >
          <b>
            {hp.value}
            {unit}
          </b>{" "}
          <span className="dim">{fmtDate(hp.date)}</span>
        </div>
      )}
    </div>
  );
}
