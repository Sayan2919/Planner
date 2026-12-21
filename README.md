# Planner

A personal planner for your day, habits, health and training. Works on phone, tablet and laptop, installs to your home screen, works offline — and keeps everything private on your own device.

**Live:** https://sayan2919.github.io/Planner/

## Features
- **Today** — tasks with a progress ring, natural-language entry ("Dentist Tue 4pm"), brain dump that sorts itself into your week and list, voice input.
- **Health** — water, sleep, movement ring, reading, ten-second mood and energy check-in.
- **Workout log** — log by category (strength, cardio, HIIT, run, swim, bike, yoga, sports) with the equipment you used.
- **Training plans** that progress like a coach, starting on the date you choose:
  - 🏋️ Gym strength — machines → dumbbells → barbells, with cardio and conditioning (90 min/day by default)
  - 🏠 Home workout — no equipment
  - 🧘 Yoga — foundations → flow → strength & balance
  - 🏃 Running — walk/run to 5K in 9 weeks, then 10K
  - 🏊 Sprint triathlon — 12 weeks to 750 m / 20 km / 5 km, with taper and race week
  - Every exercise opens an animated how-to with steps and tips (original illustrations).
- **Body** — BMI, sex- and age-based body-fat estimate, daily calories, target weight and weight chart.
- **Habits** — weekly grid with streaks, and "days since I quit" counters.
- **Year** — life wheel, goals broken into steps, and a year-in-days heat map.
- **Settings** — turn any feature on or off (presets: Everything, Productivity, Health & fitness, Minimal), 8 themes plus custom colours, backup/restore, demo data, guided setup.

## Privacy
All data is stored in the browser's local storage on each device. Nothing is sent to a server. Use **Settings → Save backup / Restore backup** to move data between devices.

## Install on your phone
Open the site, then **Share → Add to Home Screen** (iPhone) or **⋮ → Install app** (Android).

## Project structure
```
index.html          markup
css/app.css         styles (phone first; sidebar layout ≥ 960px)
js/programs.js      training program generators
js/core.js          storage, data migration, dates, parsing, dialogs
js/guides.js        exercise illustrations and how-to text
js/app.js           views and interactions
js/main.js          start-up, offline support
sw.js               service worker (offline + instant updates)
```
No build step and no dependencies — serve the folder with any static host. Run locally with `python3 -m http.server`.

## Disclaimer
Training plans and body metrics are general guidance, not medical advice.
