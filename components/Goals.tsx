"use client";

import { useState } from "react";
import { useData, Goal } from "@/lib/data";
import { parseDay, uid } from "@/lib/store";

const CATS = ["Fitness", "Health", "Career", "Money", "Learning", "Personal"];

function GoalRow({ g, compact }: { g: Goal; compact?: boolean }) {
  const { set } = useData();
  const upd = (patch: Partial<Goal>) => set((d) => ({ ...d, goals: d.goals.map((x) => (x.id === g.id ? { ...x, ...patch } : x)) }));
  const remove = () => set((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== g.id) }));
  const pct = g.done ? 100 : g.progress;

  return (
    <div className="list-row" style={{ alignItems: "flex-start" }}>
      <button
        className={`check${g.done ? " on" : ""}`}
        onClick={() => upd({ done: !g.done, progress: !g.done ? 100 : g.progress === 100 ? 90 : g.progress })}
        aria-pressed={g.done}
        aria-label={`Mark ${g.title} complete`}
      >
        {g.done ? "✓" : ""}
      </button>
      <div style={{ flex: 1 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <b className={g.done ? "done-text" : ""}>{g.title}</b>
          <span className="mono">{pct}%</span>
        </div>
        <div className="mono" style={{ marginBottom: 6 }}>
          {g.category}
          {g.due ? ` · by ${parseDay(g.due).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : ""}
        </div>
        {compact ? (
          <div className="bar" style={{ height: 6 }}><b style={{ width: `${pct}%` }} /></div>
        ) : (
          <>
            <input
              type="range"
              min="0"
              max="100"
              step="5"
              value={pct}
              onChange={(e) => { const v = Number(e.target.value); upd({ progress: v, done: v === 100 }); }}
              aria-label={`Progress for ${g.title}`}
              style={{ padding: 0, accentColor: "var(--acc)", background: "none", border: 0 }}
            />
            {g.notes && <p className="dim" style={{ margin: "4px 0 0", fontSize: 14 }}>{g.notes}</p>}
          </>
        )}
      </div>
      {!compact && <button className="ghost" onClick={remove} aria-label={`Delete ${g.title}`}>✕</button>}
    </div>
  );
}

export function GoalsCard() {
  const { data } = useData();
  const open = data.goals.filter((g) => !g.done);
  const done = data.goals.length - open.length;
  return (
    <section className="card">
      <h2 className="label"><span className="ico">★</span>{new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)} goals<span className="right">{done}/{data.goals.length} done</span></h2>
      {data.goals.length === 0 && <p className="empty">Set your goals in the Goals tab.</p>}
      {open.slice(0, 4).map((g) => <GoalRow key={g.id} g={g} compact />)}
    </section>
  );
}

export function GoalsTab() {
  const { data, set } = useData();
  const [form, setForm] = useState({ title: "", category: CATS[0], due: "", notes: "" });
  const [filter, setFilter] = useState<string>("All");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const g: Goal = { id: uid(), title: form.title.trim(), category: form.category, due: form.due || undefined, notes: form.notes.trim() || undefined, progress: 0, done: false };
    set((d) => ({ ...d, goals: [...d.goals, g] }));
    setForm({ title: "", category: form.category, due: "", notes: "" });
  };

  const cats = ["All", ...CATS.filter((c) => data.goals.some((g) => g.category === c))];
  const shown = data.goals.filter((g) => filter === "All" || g.category === filter);
  const open = shown.filter((g) => !g.done);
  const done = shown.filter((g) => g.done);
  const overall = data.goals.length ? Math.round(data.goals.reduce((a, g) => a + (g.done ? 100 : g.progress), 0) / data.goals.length) : 0;

  return (
    <div className="grid">
      <div className="c8 stack">
        <section className="card">
          <h2 className="label"><span className="ico">★</span>Goals<span className="right">{overall}% overall</span></h2>
          <div className="bar" style={{ marginBottom: 14 }}><b style={{ width: `${overall}%` }} /></div>
          {cats.length > 2 && (
            <div className="row" style={{ marginBottom: 8 }}>
              {cats.map((c) => (
                <button key={c} className={filter === c ? "primary" : ""} style={{ minHeight: 36 }} onClick={() => setFilter(c)}>{c}</button>
              ))}
            </div>
          )}
          {open.length === 0 && done.length === 0 && <p className="empty">No goals yet. Add one on the right.</p>}
          {open.map((g) => <GoalRow key={g.id} g={g} />)}
          {done.length > 0 && (
            <>
              <h3 className="mono" style={{ margin: "18px 0 4px" }}>Completed · {done.length}</h3>
              {done.map((g) => <GoalRow key={g.id} g={g} />)}
            </>
          )}
        </section>
      </div>
      <section className="card c4" style={{ alignSelf: "start" }}>
        <h2 className="label"><span className="ico">＋</span>New goal</h2>
        <form onSubmit={add} className="stack" style={{ gap: 10 }}>
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Bench 225 lb" aria-label="Goal" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} aria-label="Category">
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
          <label className="mono">
            Target date (optional)
            <input type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} style={{ marginTop: 6 }} />
          </label>
          <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Why it matters / plan (optional)" aria-label="Notes" />
          <button className="primary">Add goal</button>
        </form>
      </section>
    </div>
  );
}
