"use client";

import { useState } from "react";
import { useData, Workout } from "@/lib/data";
import { dayKey, daysBetween, parseDay, uid, weekStart } from "@/lib/store";

const TYPES = ["Strength", "Cardio", "Run", "HIIT", "Sports", "Mobility", "Other"];

function useWorkoutStats() {
  const { data } = useData();
  const year = String(new Date().getFullYear());
  const ws = weekStart();
  const today = dayKey();
  const thisYear = data.workouts.filter((w) => w.date.startsWith(year));
  const thisWeek = data.workouts.filter((w) => w.date >= ws && w.date <= today);
  const month = today.slice(0, 7);
  const thisMonth = data.workouts.filter((w) => w.date.startsWith(month));
  return { thisYear, thisWeek, thisMonth, goal: data.settings.workoutGoal };
}

/** Compact counter used on the dashboard. */
export function WorkoutCounter() {
  const { data, set } = useData();
  const { thisYear, thisWeek, goal } = useWorkoutStats();
  const [type, setType] = useState(TYPES[0]);
  const today = dayKey();
  const todayCount = data.workouts.filter((w) => w.date === today).length;

  const add = () =>
    set((d) => ({ ...d, workouts: [...d.workouts, { id: uid(), date: today, type }] }));
  const undo = () =>
    set((d) => {
      const idx = d.workouts.map((w) => w.date).lastIndexOf(today);
      if (idx < 0) return d;
      return { ...d, workouts: d.workouts.filter((_, i) => i !== idx) };
    });

  return (
    <section className="card">
      <h2 className="label">
        <span className="ico">🏋</span>Workouts
        <span className="right">{new Date().getFullYear()}</span>
      </h2>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "end" }}>
        <div>
          <div className="big">{thisYear.length}</div>
          <div className="mono" style={{ marginTop: 6 }}>of {goal} this year</div>
        </div>
        <div className="mono" style={{ textAlign: "right", lineHeight: 1.7 }}>
          {Math.max(0, goal - thisYear.length)} to go
          <br />
          {thisWeek.length} this week · {todayCount} today
        </div>
      </div>
      <div className="bar" style={{ margin: "16px 0" }}>
        <b style={{ width: `${Math.min(100, (thisYear.length / Math.max(goal, 1)) * 100)}%` }} />
      </div>
      <div className="row">
        <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Workout type" style={{ flex: "1 1 120px", width: "auto" }}>
          {TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <button onClick={undo} disabled={todayCount === 0} aria-label="Remove today's last workout">−1</button>
        <button className="primary" onClick={add}>+ Log workout</button>
      </div>
    </section>
  );
}

export function WorkoutsTab() {
  const { data, set } = useData();
  const { thisYear, thisWeek, thisMonth, goal } = useWorkoutStats();
  const [form, setForm] = useState({ date: dayKey(), type: TYPES[0], minutes: "", note: "" });

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const w: Workout = {
      id: uid(),
      date: form.date,
      type: form.type,
      minutes: form.minutes ? Number(form.minutes) : undefined,
      note: form.note.trim() || undefined,
    };
    set((d) => ({ ...d, workouts: [...d.workouts, w] }));
    setForm((f) => ({ ...f, minutes: "", note: "" }));
  };
  const remove = (id: string) => set((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));

  // Last 8 weeks, Monday-based
  const ws = parseDay(weekStart());
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const s = new Date(ws);
    s.setDate(s.getDate() - (7 - i) * 7);
    const e = new Date(s);
    e.setDate(e.getDate() + 6);
    const sk = dayKey(s);
    const ek = dayKey(e);
    return { label: s.toLocaleDateString(undefined, { month: "short", day: "numeric" }), n: data.workouts.filter((w) => w.date >= sk && w.date <= ek).length };
  });
  const maxW = Math.max(1, ...weeks.map((w) => w.n));
  const sorted = [...data.workouts].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  const totalMinutes = thisYear.reduce((a, w) => a + (w.minutes || 0), 0);

  return (
    <div className="grid">
      <div className="c5 stack">
        <WorkoutCounter />
        <section className="card">
          <h2 className="label"><span className="ico">＋</span>Log a workout</h2>
          <form onSubmit={add} className="stack" style={{ gap: 10 }}>
            <div className="row" style={{ flexWrap: "nowrap" }}>
              <input type="date" value={form.date} max={dayKey()} onChange={(e) => setForm({ ...form, date: e.target.value })} aria-label="Date" />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} aria-label="Type">
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <input type="number" inputMode="numeric" min="1" placeholder="Minutes (optional)" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} aria-label="Minutes" />
            <input placeholder="Note, e.g. Push day — bench 185×5" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} aria-label="Note" />
            <button className="primary">Save workout</button>
          </form>
        </section>
        <section className="card">
          <h2 className="label"><span className="ico">◎</span>Yearly goal</h2>
          <div className="row" style={{ flexWrap: "nowrap" }}>
            <input
              type="number"
              min="1"
              value={goal}
              onChange={(e) => set((d) => ({ ...d, settings: { ...d.settings, workoutGoal: Math.max(1, Number(e.target.value) || 1) } }))}
              aria-label="Workouts per year goal"
            />
            <span className="dim" style={{ whiteSpace: "nowrap" }}>workouts / year</span>
          </div>
        </section>
      </div>

      <div className="c7 stack">
        <section className="card">
          <h2 className="label"><span className="ico">▮</span>Last 8 weeks</h2>
          <div className="row" style={{ gap: 24, marginBottom: 18 }}>
            <Stat n={thisWeek.length} l="this week" />
            <Stat n={thisMonth.length} l="this month" />
            <Stat n={thisYear.length} l="this year" />
            <Stat n={Math.round(totalMinutes / 60)} l="hours this year" />
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "end", height: 140 }}>
            {weeks.map((w, i) => (
              <div key={i} style={{ flex: 1, display: "grid", gap: 6, justifyItems: "center", height: "100%", alignContent: "end" }}>
                <span className="mono" style={{ fontSize: 12 }}>{w.n || ""}</span>
                <div style={{ width: "100%", height: `${Math.max(4, (w.n / maxW) * 100)}px`, borderRadius: "6px 6px 3px 3px", background: i === 7 ? "var(--acc)" : "rgba(159,178,255,.3)" }} />
                <span className="mono" style={{ fontSize: 11, whiteSpace: "nowrap" }}>{w.label}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="card">
          <h2 className="label"><span className="ico">≡</span>History<span className="right">{data.workouts.length} total</span></h2>
          {sorted.length === 0 && <p className="empty">No workouts yet. Log one above.</p>}
          <div style={{ maxHeight: 460, overflow: "auto" }}>
            {sorted.slice(0, 200).map((w) => (
              <div className="list-row" key={w.id}>
                <div style={{ width: 64, flex: "none" }} className="mono">
                  {parseDay(w.date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </div>
                <div style={{ flex: 1 }}>
                  <b>{w.type}</b>
                  {w.minutes ? <span className="dim"> · {w.minutes} min</span> : null}
                  {w.note && <div className="dim" style={{ fontSize: 14 }}>{w.note}</div>}
                </div>
                <span className="mono">{daysBetween(w.date, dayKey()) === 0 ? "today" : ""}</span>
                <button className="ghost" onClick={() => remove(w.id)} aria-label="Delete workout">✕</button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Stat({ n, l }: { n: number; l: string }) {
  return (
    <div>
      <div style={{ font: "800 30px/1 var(--font-inter)" }}>{n}</div>
      <div className="mono" style={{ marginTop: 4 }}>{l}</div>
    </div>
  );
}
