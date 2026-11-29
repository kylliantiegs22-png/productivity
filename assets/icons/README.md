# Icons

Original line icons for the app. 24px grid, 2px stroke, rounded line ends and joins, pink-to-orange gradient (#FF4F9A to #FF9A4D). Open `preview.html` in a browser to see them all.

- `<name>.svg`: standalone icons with the gradient built in.
- `sprite.svg`: the same icons as `<symbol id="icon-<name>">`, using `currentColor` so the app can colour them (e.g. pink for active nav, #C8A6C4 for inactive).
- `ranks/tier-1.svg` to `tier-5.svg`: placeholder rank badges (kept sharp-cornered). Rank names are not decided yet.

| Icon | Use |
| --- | --- |
| health, home, money, work, relationship | Task categories |
| exp | EXP totals and rewards |
| streak | Streak counter |
| plan, week | Bottom navigation |

For the glow, apply `filter: drop-shadow(0 0 6px rgba(255,79,154,.45))` in CSS.
