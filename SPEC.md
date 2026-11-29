# App spec

## What we're building
A personal phone app that "game-ifies" my day-to-day productivity. I earn EXP for completing productive tasks. Each day has an EXP target; once I hit it, the day is complete and my spare time is free.

## Core rules
- Each task has an EXP value and a category (e.g. Health, Home, Money, Work). I can add, edit and delete tasks in the app.
- The night before, I plan the next day by picking the tasks I'm aiming for. The plan screen shows whether my planned EXP covers the daily target.
- During the day I tick tasks off. I can also log tasks I didn't plan.
- Daily and weekly EXP targets are set in the app (settings screen).
- Hitting the daily target marks the day "complete" and shows a full-screen "Day Complete" celebration.
- EXP above the daily target counts toward the weekly target.
- Missed days: no penalty or carry-over. A streak counter tracks completed days in a row and resets on a miss.

### Decisions (confirmed)
- The weekly total counts all EXP earned that week (EXP above the daily target is included, not counted separately).
- Default targets: 500 EXP daily, 3000 EXP weekly. Week starts Monday by default.
- Each task can be ticked once per day.
- Changing the daily target applies from today; past days keep the target they had.
- Deleting or editing a task does not change EXP already earned on past days.
- An unfinished today does not break the streak; it resets once a full day is missed.
- Day Complete shows once per day.

## Platform
A web app (PWA) I install on my phone's home screen. Mobile-first design. Data stored on the device, with an export/backup option. I don't have a Microsoft subscription, so nothing that needs Excel or Word.

## First version (build this first)
1. Today screen: EXP progress to daily target, streak, weekly total, task list to tick off, "log an unplanned task"
2. Plan tomorrow screen: pick tasks, planned EXP vs target
3. Day Complete celebration screen
4. Task list: add/edit/delete tasks, EXP value, category
5. Week view: weekly progress
6. Settings: daily/weekly targets, week start day, backup/export
Bottom navigation: Today, Plan, Week, Tasks.

## Look and feel
Polished, chill and cinematic, inspired by the mood of GTA 6 (not its logos, fonts or branding).
- Dark screens with lots of breathing room
- Shapes: sharp-cornered rectangles only. No rounded corners, no slants.
- Avoid the generic "AI app" look: no rounded cards everywhere. Lists and stats sit directly on the background, separated by thin divider lines. Use filled rectangles only for things I interact with (buttons, tags, progress bar, checkboxes).
- Fonts: Bebas Neue for headings and numbers, Inter for body text
- Smooth animations: glow when a task is ticked, EXP counting up, progress bar filling
- Subtle glow on accents, never loud or cluttered
- No emoji; use simple line icons

## Colour palette (sunset)
- #160B26  background (deep purple-navy)
- #2B1342  progress bar track, unselected buttons
- #3A1C55  divider lines
- #FF4F9A  main accent: EXP numbers, active nav, highlights
- #FF9A4D  second accent: used in a pink-to-orange gradient on buttons, progress bar and tags
- #FFEBD9  main text
- #C8A6C4  secondary text and labels
- Text on pink/orange buttons uses the background colour (#160B26)
Use only these colours unless I approve additions.

## How to work with me
- Keep responses simple and concise.
- Don't guess key decisions (features, rules, design, tech). Ask me first.
- Build in small steps and get the basic version working before adding extras.
- Keep a running "ideas for later" list instead of adding unrequested features.

## Animations
- Key words fly in from the side of the screen when a screen opens: headings like "TODAY" and "PLAN TOMORROW", and the big EXP number.
- Day Complete screen: "DAY" flies in from the left and "COMPLETE" from the right, then "+550 EXP" slides up, followed by the stats one by one.
- Keep it smooth and quick (about 0.3–0.5 seconds, easing to a soft stop), staggered so items arrive one after another rather than all at once.
- Only the big moments get fly-ins. Body text and task lists just fade in gently, so it stays chill rather than busy.
- Respect the phone's "reduce motion" setting: if it's on, fade instead of fly.
