"use client";

import { useEffect, useRef, useState } from "react";
import { DataProvider, useData, emptyData, Data } from "@/lib/data";
import { WorkoutCounter, WorkoutsTab } from "@/components/Workouts";
import { BodyCard, BodyTab } from "@/components/Body";
import { HabitsToday, HabitsTab } from "@/components/Habits";
import { StreaksCard, StreaksTab } from "@/components/Streaks";
import { GoalsCard, GoalsTab } from "@/components/Goals";
import { TodoCard, TodosTab } from "@/components/Todos";
import styles from "./page.module.css";

const TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "workouts", label: "Workouts" },
  { id: "body", label: "Body" },
  { id: "habits", label: "Habits" },
  { id: "streaks", label: "Streaks" },
  { id: "goals", label: "Goals" },
  { id: "todo", label: "To-do" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export default function Page() {
  return (
    <DataProvider>
      <App />
    </DataProvider>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function App() {
  const { data, loaded } = useData();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const readHash = () => {
      const h = window.location.hash.slice(1) as TabId;
      setTab(TABS.some((t) => t.id === h) ? h : "dashboard");
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  const go = (id: TabId) => {
    setTab(id);
    history.replaceState(null, "", id === "dashboard" ? window.location.pathname : `#${id}`);
    window.scrollTo({ top: 0 });
  };

  const year = now?.getFullYear() ?? 2026;
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const yearPct = now ? ((now.getTime() - start) / (end - start)) * 100 : 0;
  const dayOfYear = now ? Math.floor((now.getTime() - start) / 864e5) + 1 : 0;

  return (
    <>
      <header className={styles.header}>
        <div>
          <p className="mono" style={{ margin: "0 0 6px" }}>
            {now ? `${greeting()} · ${now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}` : "\u00a0"}
          </p>
          <h1 className={styles.title}>Welcome, {data.settings.name}</h1>
        </div>
        <div className={styles.year}>
          <div className="mono" style={{ marginBottom: 8 }}>
            {now ? `Day ${dayOfYear} of ${year} · ${Math.round(yearPct)}% done` : "\u00a0"}
          </div>
          <div className="bar"><b style={{ width: `${yearPct}%` }} /></div>
        </div>
      </header>

      <div className={styles.tabBar}>
        <nav className={styles.tabs} aria-label="Sections">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? styles.active : ""} onClick={() => go(t.id)} aria-current={tab === t.id ? "page" : undefined}>
              {t.label}
            </button>
          ))}
        </nav>
      </div>

      <main className={styles.main} style={{ opacity: loaded ? 1 : 0 }}>
        {tab === "dashboard" && (
          <div className="grid">
            <div className="c5 stack">
              <WorkoutCounter />
              <HabitsToday />
            </div>
            <div className="c7 stack">
              <BodyCard />
              <StreaksCard />
            </div>
            <div className="c6"><TodoCard /></div>
            <div className="c6"><GoalsCard /></div>
          </div>
        )}
        {tab === "workouts" && <WorkoutsTab />}
        {tab === "body" && <BodyTab />}
        {tab === "habits" && <HabitsTab />}
        {tab === "streaks" && <StreaksTab />}
        {tab === "goals" && <GoalsTab />}
        {tab === "todo" && <TodosTab />}
      </main>

      <Backup />
    </>
  );
}

/** Data lives in this browser, so offer a simple export/import. */
function Backup() {
  const { data, set } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `manil-dashboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text()) as Partial<Data>;
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.habits)) throw new Error();
      set(() => ({ ...emptyData, ...parsed, settings: { ...emptyData.settings, ...parsed.settings } }) as Data);
      setMsg("Backup restored.");
    } catch {
      setMsg("That file isn't a dashboard backup.");
    }
  };

  return (
    <footer className={styles.footer}>
      <span className="mono">Your data is saved in this browser.</span>
      <div className="row">
        <button className="ghost" style={{ color: "var(--dim)" }} onClick={exportData}>Export backup</button>
        <button className="ghost" style={{ color: "var(--dim)" }} onClick={() => fileRef.current?.click()}>Import backup</button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
      </div>
      {msg && <span className="mono" style={{ color: "var(--acc)" }}>{msg}</span>}
    </footer>
  );
}
