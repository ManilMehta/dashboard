"use client";

import { useState } from "react";
import { useData, Todo } from "@/lib/data";
import { uid } from "@/lib/store";

function useTodoActions() {
  const { set } = useData();
  return {
    add: (text: string, priority: Todo["priority"] = "normal") =>
      set((d) => ({ ...d, todos: [{ id: uid(), text, done: false, createdAt: Date.now(), priority }, ...d.todos] })),
    toggle: (id: string) => set((d) => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) })),
    remove: (id: string) => set((d) => ({ ...d, todos: d.todos.filter((t) => t.id !== id) })),
    flag: (id: string) =>
      set((d) => ({ ...d, todos: d.todos.map((t) => (t.id === id ? { ...t, priority: t.priority === "high" ? "normal" : "high" } : t)) })),
    clearDone: () => set((d) => ({ ...d, todos: d.todos.filter((t) => !t.done) })),
  };
}

const order = (a: Todo, b: Todo) =>
  Number(a.done) - Number(b.done) || Number(b.priority === "high") - Number(a.priority === "high") || b.createdAt - a.createdAt;

function TodoRow({ t }: { t: Todo }) {
  const { toggle, remove, flag } = useTodoActions();
  return (
    <div className="list-row">
      <button className={`check${t.done ? " on" : ""}`} onClick={() => toggle(t.id)} aria-pressed={t.done} aria-label={`Complete ${t.text}`}>
        {t.done ? "✓" : ""}
      </button>
      <span style={{ flex: 1 }} className={t.done ? "done-text" : ""}>{t.text}</span>
      <button
        className="ghost"
        onClick={() => flag(t.id)}
        aria-label={t.priority === "high" ? "Unmark priority" : "Mark priority"}
        style={{ color: t.priority === "high" ? "var(--warm)" : undefined }}
      >
        {t.priority === "high" ? "★" : "☆"}
      </button>
      <button className="ghost" onClick={() => remove(t.id)} aria-label={`Delete ${t.text}`}>✕</button>
    </div>
  );
}

function AddTodo() {
  const { add } = useTodoActions();
  const [text, setText] = useState("");
  return (
    <form
      className="inline-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        add(text.trim());
        setText("");
      }}
    >
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a to-do…" aria-label="New to-do" />
      <button className="primary">Add</button>
    </form>
  );
}

export function TodoCard() {
  const { data } = useData();
  const open = data.todos.filter((t) => !t.done).sort(order);
  return (
    <section className="card">
      <h2 className="label"><span className="ico">☰</span>To-do<span className="right">{open.length} open</span></h2>
      <AddTodo />
      <div style={{ marginTop: 8 }}>
        {open.length === 0 && <p className="empty">All clear.</p>}
        {open.slice(0, 6).map((t) => <TodoRow key={t.id} t={t} />)}
        {open.length > 6 && <p className="mono" style={{ margin: "8px 0 0" }}>+{open.length - 6} more in the To-do tab</p>}
      </div>
    </section>
  );
}

export function TodosTab() {
  const { data } = useData();
  const { clearDone } = useTodoActions();
  const [view, setView] = useState<"open" | "done" | "all">("open");
  const list = data.todos.filter((t) => (view === "all" ? true : view === "done" ? t.done : !t.done)).sort(order);
  const doneCount = data.todos.filter((t) => t.done).length;

  return (
    <section className="card" style={{ maxWidth: 760, margin: "0 auto" }}>
      <h2 className="label"><span className="ico">☰</span>To-do list<span className="right">★ = priority</span></h2>
      <AddTodo />
      <div className="row" style={{ margin: "14px 0 6px" }}>
        {(["open", "done", "all"] as const).map((v) => (
          <button key={v} className={view === v ? "primary" : ""} style={{ minHeight: 36, textTransform: "capitalize" }} onClick={() => setView(v)}>
            {v}
          </button>
        ))}
        {doneCount > 0 && (
          <button className="ghost" style={{ marginLeft: "auto" }} onClick={clearDone}>Clear {doneCount} done</button>
        )}
      </div>
      {list.length === 0 && <p className="empty">{view === "done" ? "Nothing finished yet." : "Nothing here — add something above."}</p>}
      {list.map((t) => <TodoRow key={t.id} t={t} />)}
    </section>
  );
}
