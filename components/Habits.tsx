"use client";

import { useState } from "react";
import { useData, Habit } from "@/lib/data";
import { dayKey, daysAgo, parseDay, uid } from "@/lib/store";

/** Consecutive days done, counting back from today (or yesterday if today isn't checked yet). */
export function habitStreak(h: Habit) {
  const done = new Set(h.done);
  let i = done.has(dayKey()) ? 0 : 1;
  let n = 0;
  while (done.has(daysAgo(i))) { n++; i++; }
  return n;
}

export function bestStreak(h: Habit) {
  const days = [...new Set(h.done)].sort();
  let best = 0, run = 0, prev = "";
  for (const d of days) {
    if (prev) {
      const p = parseDay(prev); p.setDate(p.getDate() + 1);
      run = dayKey(p) === d ? run + 1 : 1;
    } else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

function rate30(h: Habit) {
  const start = h.createdAt > daysAgo(29) ? h.createdAt : daysAgo(29);
  const total = Math.round((parseDay(dayKey()).getTime() - parseDay(start).getTime()) / 864e5) + 1;
  const n = h.done.filter((d) => d >= start).length;
  return Math.round((n / Math.max(total, 1)) * 100);
}

function useHabitActions() {
  const { set } = useData();
  const toggle = (id: string, day: string) =>
    set((d) => ({
      ...d,
      habits: d.habits.map((h) =>
        h.id !== id ? h : { ...h, done: h.done.includes(day) ? h.done.filter((x) => x !== day) : [...h.done, day] }
      ),
    }));
  const add = (name: string) =>
    set((d) => ({ ...d, habits: [...d.habits, { id: uid(), name, createdAt: dayKey(), done: [] }] }));
  const remove = (id: string) => set((d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) }));
  const rename = (id: string, name: string) =>
    set((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, name } : h)) }));
  return { toggle, add, remove, rename };
}

function AddHabit() {
  const { add } = useHabitActions();
  const [name, setName] = useState("");
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        add(name.trim());
        setName("");
      }}
    >
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New habit, e.g. Drink 3L water" aria-label="New habit" />
      <button className="primary">Add</button>
    </form>
  );
}

/** Today's check-off list for the dashboard. */
export function HabitsToday() {
  const { data } = useData();
  const { toggle } = useHabitActions();
  const today = dayKey();
  const habits = data.habits;
  const doneCount = habits.filter((h) => h.done.includes(today)).length;

  return (
    <section className="card">
      <h2 className="label">
        <span className="ico">✓</span>Today&apos;s habits
        <span className="right">{doneCount}/{habits.length}</span>
      </h2>
      {habits.length > 0 && (
        <div className="bar" style={{ marginBottom: 10 }}>
          <b style={{ width: `${(doneCount / habits.length) * 100}%` }} />
        </div>
      )}
      {habits.length === 0 && <p className="empty">No habits yet. Add your first one below.</p>}
      {habits.map((h) => {
        const on = h.done.includes(today);
        const s = habitStreak(h);
        return (
          <div className="list-row" key={h.id}>
            <button className={`check${on ? " on" : ""}`} onClick={() => toggle(h.id, today)} aria-pressed={on} aria-label={`Mark ${h.name} done today`}>
              {on ? "✓" : ""}
            </button>
            <span style={{ flex: 1 }} className={on ? "done-text" : ""}>{h.name}</span>
            {s > 0 && <span className="mono" style={{ color: "var(--warm)" }}>🔥 {s}</span>}
          </div>
        );
      })}
      <AddHabit />
    </section>
  );
}

export function HabitsTab() {
  const { data } = useData();
  const { toggle, remove, rename } = useHabitActions();
  const [editing, setEditing] = useState<string | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => daysAgo(i)); // today first

  return (
    <div className="stack">
      <section className="card">
        <h2 className="label"><span className="ico">✓</span>Habit tracker<span className="right">today first</span></h2>
        {data.habits.length === 0 && <p className="empty">Create a habit to start tracking it every day.</p>}
        {data.habits.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 560 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }} className="mono">Habit</th>
                  {days.map((d) => (
                    <th key={d} className="mono" style={{ fontWeight: 500, padding: "0 2px", color: d === dayKey() ? "var(--acc)" : undefined }}>
                      {parseDay(d).toLocaleDateString(undefined, { weekday: "narrow" })}
                      <div style={{ fontSize: 11 }}>{parseDay(d).getDate()}</div>
                    </th>
                  ))}
                  <th className="mono" style={{ fontWeight: 500 }}>Streak</th>
                  <th className="mono" style={{ fontWeight: 500 }}>Best</th>
                  <th className="mono" style={{ fontWeight: 500 }}>30d</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.habits.map((h) => (
                  <tr key={h.id} style={{ borderTop: "1px solid var(--edge)" }}>
                    <td style={{ padding: "10px 8px 10px 0" }}>
                      {editing === h.id ? (
                        <input
                          autoFocus
                          defaultValue={h.name}
                          onBlur={(e) => { if (e.target.value.trim()) rename(h.id, e.target.value.trim()); setEditing(null); }}
                          onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditing(null); }}
                          aria-label="Habit name"
                        />
                      ) : (
                        <button className="ghost" style={{ color: "var(--ink)", padding: 0, textAlign: "left", fontWeight: 600 }} onClick={() => setEditing(h.id)} title="Rename">
                          {h.name}
                        </button>
                      )}
                    </td>
                    {days.map((d) => {
                      const on = h.done.includes(d);
                      return (
                        <td key={d} style={{ textAlign: "center", padding: "4px 2px" }}>
                          <button className={`check${on ? " on" : ""}`} style={{ margin: "auto" }} onClick={() => toggle(h.id, d)} aria-pressed={on} aria-label={`${h.name} on ${d}`}>
                            {on ? "✓" : ""}
                          </button>
                        </td>
                      );
                    })}
                    <td style={{ textAlign: "center", color: "var(--warm)", fontWeight: 700 }}>{habitStreak(h)}</td>
                    <td style={{ textAlign: "center" }} className="dim">{bestStreak(h)}</td>
                    <td style={{ textAlign: "center" }} className="dim">{rate30(h)}%</td>
                    <td style={{ textAlign: "right" }}>
                      <button className="ghost" onClick={() => remove(h.id)} aria-label={`Delete ${h.name}`}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <AddHabit />
      </section>
    </div>
  );
}
