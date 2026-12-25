"use client";

import { useState } from "react";
import { useData, Streak } from "@/lib/data";
import { dayKey, daysBetween, uid } from "@/lib/store";

const milestone = (n: number) => (n < 7 ? 7 : n < 14 ? 14 : n < 30 ? 30 : n < 60 ? 60 : n < 100 ? 100 : Math.ceil((n + 1) / 100) * 100);

function StreakRow({ s, compact }: { s: Streak; compact?: boolean }) {
  const { set } = useData();
  const n = Math.max(0, daysBetween(s.since, dayKey()));
  const best = Math.max(s.best, n);
  const next = milestone(n);

  const slip = () =>
    set((d) => ({
      ...d,
      streaks: d.streaks.map((x) => (x.id === s.id ? { ...x, best: Math.max(x.best, n), since: dayKey(), slips: [...x.slips, dayKey()] } : x)),
    }));
  const remove = () => set((d) => ({ ...d, streaks: d.streaks.filter((x) => x.id !== s.id) }));

  return (
    <div className="list-row" style={{ alignItems: "center", gap: 14 }}>
      <div style={{ width: 56, flex: "none", textAlign: "center" }}>
        <div style={{ font: "800 32px/1 var(--font-inter)" }}>{n}</div>
        <div className="mono" style={{ fontSize: 11, marginTop: 4 }}>days</div>
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, color: "var(--warm)" }}>{s.name}</div>
        <div className="mono">{next - n} to go to {next} · best {best}{!compact && s.slips.length ? ` · ${s.slips.length} slips` : ""}</div>
        <div className="bar" style={{ height: 6, marginTop: 6 }}><b style={{ width: `${(n / next) * 100}%` }} /></div>
      </div>
      <button onClick={slip} style={{ color: "var(--warm)", borderColor: "rgba(255,210,122,.35)", fontStyle: "italic", fontWeight: 700 }}>
        Slipped
      </button>
      {!compact && <button className="ghost" onClick={remove} aria-label={`Delete ${s.name}`}>✕</button>}
    </div>
  );
}

function AddStreak() {
  const { set } = useData();
  const [name, setName] = useState("");
  const [since, setSince] = useState(dayKey());
  return (
    <form
      className="inline-form"
      style={{ flexWrap: "wrap" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        set((d) => ({ ...d, streaks: [...d.streaks, { id: uid(), name: name.trim(), since, best: 0, slips: [] }] }));
        setName("");
        setSince(dayKey());
      }}
    >
      <input style={{ flex: "2 1 200px" }} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. No scrolling in bed" aria-label="New streak" />
      <input style={{ flex: "1 1 140px" }} type="date" value={since} max={dayKey()} onChange={(e) => setSince(e.target.value)} aria-label="Started on" />
      <button className="primary">Start streak</button>
    </form>
  );
}

export function StreaksCard() {
  const { data } = useData();
  return (
    <section className="card">
      <h2 className="label"><span className="ico">◎</span>Streaks<span className="right">days since</span></h2>
      {data.streaks.length === 0 && <p className="empty">No streaks yet — start one in the Streaks tab.</p>}
      {data.streaks.map((s) => <StreakRow key={s.id} s={s} compact />)}
    </section>
  );
}

export function StreaksTab() {
  const { data } = useData();
  return (
    <section className="card">
      <h2 className="label"><span className="ico">◎</span>Streaks<span className="right">things you&apos;re quitting or keeping up</span></h2>
      {data.streaks.length === 0 && <p className="empty">A streak counts the days since you started. Tap Slipped to reset it — your best run is kept.</p>}
      {data.streaks.map((s) => <StreakRow key={s.id} s={s} />)}
      <AddStreak />
    </section>
  );
}
