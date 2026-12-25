"use client";

import { useCallback, useEffect, useState } from "react";

/** State that is saved in this browser's localStorage. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue(JSON.parse(raw) as T);
    } catch {}
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }, [key, value, loaded]);

  const update = useCallback((fn: T | ((prev: T) => T)) => setValue(fn), []);
  return [value, update, loaded] as const;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local date as YYYY-MM-DD (not UTC). */
export function dayKey(d: Date = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dayKey(d);
}

export function daysBetween(a: string, b: string) {
  return Math.round(
    (new Date(b + "T12:00").getTime() - new Date(a + "T12:00").getTime()) / 864e5
  );
}

export function parseDay(k: string) {
  return new Date(k + "T12:00");
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

/** Monday-based start of this week. */
export function weekStart() {
  const d = new Date();
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  return dayKey(d);
}
