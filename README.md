# IronStreak

A 12-minute daily training app for a kettlebell and two dumbbells. Built for belly fat loss, full-body muscle, and a daily habit. No accounts, no backend. Progress is stored on your device.

**Live app:** https://a7madm.github.io/ironstreak/

## What it does

- **Daily 12-minute workout**: warm-up + 10 moves, 1 round, timed work with 20 seconds rest, with a live timer, beep cues, step-by-step instructions, and a screen that stays awake.
- **Same workout every day**: one full-body circuit, so every session is the same and progress is easy to judge.
- **Streaks**: current streak, best streak, and a 7-day strip. A day counts once you finish the full workout. Missing one day resets the streak.
- **Progress**: total workouts, minutes moved, a 35-day heatmap, and badges.
- **Body log**: weight and waist, with a waist trend chart.
- **Backup**: export and import your data as JSON.
- **Works offline** once loaded, and installs to your iPhone or iPad home screen.

## Install on iPhone / iPad

1. Open the live link in **Safari** (not Chrome, for this step).
2. Tap the **Share** button, then **Add to Home Screen**.
3. Launch **IronStreak** from the home screen. It opens full screen.

## The daily workout

Start with a 50-second warm-up of jumping jacks (or jogging on the spot), then do the ten moves, one round each. Each move gets a 5-second get-ready countdown first.

| # | Move | Load | Targets |
|---|------|------|---------|
| 1 | Kettlebell swing | 8 kg | Belly, hips, cardio |
| 2 | Goblet squat | 8 kg | Legs, glutes |
| 3 | Push-ups | Bodyweight | Chest, shoulders, triceps |
| 4 | Dumbbell bicep curl | 2 × 4 kg | Biceps |
| 5 | Dumbbell hammer curl | 2 × 4 kg | Hands, forearms, arms |
| 6 | Overhead triceps extension | 4 kg | Triceps |
| 7 | Kettlebell sit-up | 8 kg | Belly, core |
| 8 | Bicycle crunches | Bodyweight | Belly, obliques |
| 9 | Superman | Bodyweight | Back, glutes |
| 10 | Mountain climbers | Bodyweight | Belly, cardio |

Each move has numbered steps, a common mistake to avoid, an animated figure, and a link to a form guide on YouTube.

Progression: once the 12 minutes feel easy for two weeks, slow the lowering phase to 3 seconds, or add a second round.

## Safety

Warm up for about 1 minute first. Keep your back flat and the weight controlled. Stop if you feel sharp or joint pain. If your form breaks, use a lighter bell or slow down.

## Develop locally

No build step. Serve the folder with any static server:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Pushed to `main`. GitHub Pages serves the repo root.

## Privacy

Everything stays in your browser's local storage on your device. Nothing is sent anywhere. Safari may clear website data for sites you haven't opened in a while, so export a backup now and then (Progress → Export backup).
