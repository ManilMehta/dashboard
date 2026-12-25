# Manil's dashboard

A personal dashboard for tracking workouts, body stats, habits, streaks, goals and to-dos. Built with Next.js (App Router) and TypeScript, ready to deploy on Vercel.

## Features

- **Dashboard** – today at a glance: workout counter, today's habits, weight and body-fat trend, streaks, to-dos and goals
- **Workouts** – one-tap counter plus a detailed log (type, minutes, notes), yearly goal, last-8-weeks chart and history
- **Body** – daily weight and body-fat entries, an interactive graph (30d / 90d / 1y / all), targets, lb/kg
- **Habits** – create, rename and delete habits; check off any of the last 7 days; current streak, best streak and 30-day rate
- **Streaks** – "days since" counters with a Slipped button that resets the count and keeps your best run
- **Goals** – goals with category, target date, notes and a progress slider
- **To-do** – add, complete, star as priority, delete, clear completed

Data is saved in the browser's localStorage. Use **Export backup** and **Import backup** at the bottom of the page to move it between devices.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this repo to GitHub.
2. On vercel.com, choose **Add New → Project** and import the repo.
3. Keep the default settings (framework: Next.js) and click **Deploy**.

## Project layout

```
app/
  layout.tsx        fonts, metadata
  page.tsx          header, tabs, backup
  globals.css       theme and shared styles
components/         one file per feature + LineChart
lib/
  data.tsx          data types and the shared store
  store.ts          localStorage hook and date helpers
```
