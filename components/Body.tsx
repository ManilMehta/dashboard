"use client";

import { useState } from "react";
import { useData, BodyEntry } from "@/lib/data";
import { dayKey, daysAgo, parseDay } from "@/lib/store";
import LineChart from "./LineChart";

type Metric = "weight" | "bodyFat";
type Range = "30" | "90" | "365" | "all";

function sortedBody(body: BodyEntry[]) {
  return [...body].sort((a, b) => (a.date < b.date ? -1 : 1));
}

function latest(body: BodyEntry[], m: Metric) {
  const s = sortedBody(body).filter((e) => e[m] != null);
  return { last: s[s.length - 1], first: s[0], list: s };
}

/** Daily weigh-in form. Saving again on the same day replaces that day's numbers. */
function BodyForm({ compact = false }: { compact?: boolean }) {
  const { data, set } = useData();
  const unit = data.settings.unit;
  const [date, setDate] = useState(dayKey());
  const existing = data.body.find((e) => e.date === date);
  const [weight, setWeight] = useState("");
  const [fat, setFat] = useState("");
  const [saved, setSaved] = useState(false);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const w = weight ? Number(weight) : undefined;
    const f = fat ? Number(fat) : undefined;
    if (w == null && f == null) return;
    set((d) => {
      const prev = d.body.find((x) => x.date === date) || { date };
      const next = { ...prev, ...(w != null ? { weight: w } : {}), ...(f != null ? { bodyFat: f } : {}) };
      return { ...d, body: [...d.body.filter((x) => x.date !== date), next] };
    });
    setWeight("");
    setFat("");
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <form onSubmit={save} className="stack" style={{ gap: 10 }}>
      {!compact && (
        <input type="date" value={date} max={dayKey()} onChange={(e) => setDate(e.target.value)} aria-label="Date" />
      )}
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0"
          placeholder={existing?.weight != null ? `${existing.weight} ${unit}` : `Weight (${unit})`}
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          aria-label={`Weight in ${unit}`}
        />
        <input
          type="number"
          inputMode="decimal"
          step="0.1"
          min="0"
          max="80"
          placeholder={existing?.bodyFat != null ? `${existing.bodyFat}%` : "Body fat %"}
          value={fat}
          onChange={(e) => setFat(e.target.value)}
          aria-label="Body fat percent"
        />
      </div>
      <button className="primary">{saved ? "Saved ✓" : existing ? "Update entry" : "Log today"}</button>
    </form>
  );
}

function Delta({ now, then, unit, lowerIsBetter = true }: { now?: number; then?: number; unit: string; lowerIsBetter?: boolean }) {
  if (now == null || then == null) return null;
  const d = +(now - then).toFixed(1);
  if (d === 0) return <span className="mono">no change</span>;
  const good = lowerIsBetter ? d < 0 : d > 0;
  return (
    <span className="mono" style={{ color: good ? "var(--good)" : "var(--warm)" }}>
      {d > 0 ? "▲" : "▼"} {Math.abs(d)}
      {unit}
    </span>
  );
}

/** Compact card used on the dashboard. */
export function BodyCard() {
  const { data } = useData();
  const unit = data.settings.unit;
  const w = latest(data.body, "weight");
  const f = latest(data.body, "bodyFat");
  const pts = w.list.filter((e) => e.date >= daysAgo(30)).map((e) => ({ date: e.date, value: e.weight! }));
  const prevW = w.list.length > 1 ? w.list[w.list.length - 2].weight : undefined;
  const prevF = f.list.length > 1 ? f.list[f.list.length - 2].bodyFat : undefined;

  return (
    <section className="card">
      <h2 className="label"><span className="ico">⚖</span>Body<span className="right">last 30 days</span></h2>
      <div className="row" style={{ gap: 28, marginBottom: 12 }}>
        <div>
          <div style={{ font: "800 36px/1 var(--font-inter)" }}>
            {w.last?.weight ?? "—"}
            <span className="dim" style={{ fontSize: 16, fontWeight: 500 }}> {unit}</span>
          </div>
          <Delta now={w.last?.weight} then={prevW} unit={` ${unit}`} />
        </div>
        <div>
          <div style={{ font: "800 36px/1 var(--font-inter)" }}>
            {f.last?.bodyFat ?? "—"}
            <span className="dim" style={{ fontSize: 16, fontWeight: 500 }}> %</span>
          </div>
          <Delta now={f.last?.bodyFat} then={prevF} unit="%" />
        </div>
      </div>
      <LineChart points={pts} unit={` ${unit}`} height={150} goal={data.settings.weightGoal} />
      <div style={{ marginTop: 12 }}>
        <BodyForm compact />
      </div>
    </section>
  );
}

export function BodyTab() {
  const { data, set } = useData();
  const unit = data.settings.unit;
  const [metric, setMetric] = useState<Metric>("weight");
  const [range, setRange] = useState<Range>("90");

  const all = latest(data.body, metric);
  const cutoff = range === "all" ? "" : daysAgo(Number(range));
  const pts = all.list.filter((e) => e.date >= cutoff).map((e) => ({ date: e.date, value: e[metric]! }));
  const u = metric === "weight" ? ` ${unit}` : "%";
  const goal = metric === "weight" ? data.settings.weightGoal : data.settings.bodyFatGoal;
  const vals = pts.map((p) => p.value);
  const avg7 = (() => {
    const v = all.list.filter((e) => e.date >= daysAgo(7)).map((e) => e[metric]!);
    return v.length ? +(v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : undefined;
  })();

  const history = sortedBody(data.body).reverse();
  const remove = (date: string) => set((d) => ({ ...d, body: d.body.filter((e) => e.date !== date) }));
  const setSetting = (k: "weightGoal" | "bodyFatGoal", v: string) =>
    set((d) => ({ ...d, settings: { ...d.settings, [k]: v ? Number(v) : undefined } }));

  return (
    <div className="grid">
      <section className="card c8">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 16 }}>
          <div className="row">
            <button className={metric === "weight" ? "primary" : ""} onClick={() => setMetric("weight")}>Weight</button>
            <button className={metric === "bodyFat" ? "primary" : ""} onClick={() => setMetric("bodyFat")}>Body fat</button>
          </div>
          <div className="row" style={{ gap: 4 }}>
            {(["30", "90", "365", "all"] as Range[]).map((r) => (
              <button key={r} className={range === r ? "primary" : "ghost"} style={{ minHeight: 36, padding: "0 12px" }} onClick={() => setRange(r)}>
                {r === "all" ? "All" : r === "365" ? "1y" : `${r}d`}
              </button>
            ))}
          </div>
        </div>
        <div className="row" style={{ gap: 28, marginBottom: 14 }}>
          <Big label="latest" v={all.last?.[metric]} u={u} />
          <Big label="7-day avg" v={avg7} u={u} />
          <Big label="lowest" v={vals.length ? Math.min(...vals) : undefined} u={u} />
          <div>
            <div style={{ font: "800 28px/1.1 var(--font-inter)" }}>
              <Delta now={all.last?.[metric]} then={all.first?.[metric]} unit={u} />
            </div>
            <div className="mono">since start</div>
          </div>
        </div>
        <LineChart points={pts} unit={u} goal={goal} height={280} color={metric === "weight" ? "#9fb2ff" : "#ffd27a"} />
      </section>

      <div className="c4 stack">
        <section className="card">
          <h2 className="label"><span className="ico">＋</span>Daily entry</h2>
          <BodyForm />
          <p className="mono" style={{ margin: "10px 0 0" }}>Fill in either or both. Saving the same day again updates it.</p>
        </section>
        <section className="card">
          <h2 className="label"><span className="ico">◎</span>Targets</h2>
          <div className="stack" style={{ gap: 10 }}>
            <label className="row" style={{ flexWrap: "nowrap" }}>
              <span className="dim" style={{ width: 90, flex: "none" }}>Weight</span>
              <input type="number" step="0.1" placeholder={unit} value={data.settings.weightGoal ?? ""} onChange={(e) => setSetting("weightGoal", e.target.value)} />
            </label>
            <label className="row" style={{ flexWrap: "nowrap" }}>
              <span className="dim" style={{ width: 90, flex: "none" }}>Body fat</span>
              <input type="number" step="0.1" placeholder="%" value={data.settings.bodyFatGoal ?? ""} onChange={(e) => setSetting("bodyFatGoal", e.target.value)} />
            </label>
            <div className="row">
              <span className="dim">Units</span>
              {(["lb", "kg"] as const).map((x) => (
                <button key={x} className={unit === x ? "primary" : ""} style={{ minHeight: 36 }} onClick={() => set((d) => ({ ...d, settings: { ...d.settings, unit: x } }))}>
                  {x}
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>

      <section className="card c12">
        <h2 className="label"><span className="ico">≡</span>Log<span className="right">{history.length} days</span></h2>
        {history.length === 0 && <p className="empty">No entries yet.</p>}
        <div style={{ maxHeight: 360, overflow: "auto" }}>
          {history.map((e) => (
            <div key={e.date} className="list-row">
              <span className="mono" style={{ width: 110, flex: "none" }}>
                {parseDay(e.date).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </span>
              <span style={{ flex: 1 }}>{e.weight != null ? `${e.weight} ${unit}` : "—"}</span>
              <span style={{ flex: 1 }}>{e.bodyFat != null ? `${e.bodyFat}%` : "—"}</span>
              <button className="ghost" onClick={() => remove(e.date)} aria-label="Delete entry">✕</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function Big({ label, v, u }: { label: string; v?: number; u: string }) {
  return (
    <div>
      <div style={{ font: "800 28px/1.1 var(--font-inter)" }}>
        {v ?? "—"}
        {v != null && <span className="dim" style={{ fontSize: 14, fontWeight: 500 }}>{u}</span>}
      </div>
      <div className="mono">{label}</div>
    </div>
  );
}
