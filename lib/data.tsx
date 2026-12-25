"use client";

import { createContext, useContext } from "react";
import { useStored } from "./store";

export type Workout = { id: string; date: string; type: string; minutes?: number; note?: string };
export type BodyEntry = { date: string; weight?: number; bodyFat?: number };
export type Habit = { id: string; name: string; createdAt: string; done: string[]; archived?: boolean };
export type Streak = { id: string; name: string; since: string; best: number; slips: string[] };
export type Goal = {
  id: string;
  title: string;
  category: string;
  due?: string;
  progress: number; // 0-100
  done: boolean;
  notes?: string;
};
export type Todo = { id: string; text: string; done: boolean; createdAt: number; priority: "high" | "normal" };
export type Settings = { name: string; workoutGoal: number; unit: "lb" | "kg"; weightGoal?: number; bodyFatGoal?: number };

export type Data = {
  version: 1;
  workouts: Workout[];
  body: BodyEntry[];
  habits: Habit[];
  streaks: Streak[];
  goals: Goal[];
  todos: Todo[];
  settings: Settings;
};

export const emptyData: Data = {
  version: 1,
  workouts: [],
  body: [],
  habits: [],
  streaks: [],
  goals: [],
  todos: [],
  settings: { name: "Manil", workoutGoal: 200, unit: "lb" },
};

type Ctx = {
  data: Data;
  set: (fn: (d: Data) => Data) => void;
  loaded: boolean;
};

const DataContext = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData, loaded] = useStored<Data>("manil-dashboard-v1", emptyData);
  const set = (fn: (d: Data) => Data) => setData((prev) => fn({ ...emptyData, ...prev }));
  return (
    <DataContext.Provider value={{ data: { ...emptyData, ...data }, set, loaded }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be inside DataProvider");
  return ctx;
}
