// Paths copied from assets/icons/sprite.svg (the approved icon set), plus a few
// small UI glyphs drawn on the same 24px grid with the same 2px stroke.
const PATHS: Record<string, string[]> = {
  health: ['M2 13h4l2.5-6 4 11 3-8 1.5 3H22'],
  home: ['M3 11 12 3l9 8M5 9.5V21h14V9.5M10 21v-6h4v6'],
  money: ['M2 6h20v12H2z', 'M12 8.5 15.5 12 12 15.5 8.5 12z', 'M5 9v0M19 15v0'],
  relationship: ['M12 20.5s-8.5-5-8.5-11A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8.5 2.5c0 6-8.5 11-8.5 11z'],
  work: ['M2 7h20v13H2zM8 7V3h8v4M2 12h20M11 12v2h2v-2'],
  exp: ['M13 2 4 14h7l-1 8 9-12h-7z'],
  streak: ['M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 1.5-4.5 3-6 0 2 1 3 2 3 0-4-1-6 1-9z'],
  week: ['M3 5h18v16H3zM3 10h18M8 2v4M16 2v4M7 14h2M11 14h2M15 14h2M7 17h2'],
  plan: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 1v4M12 19v4M1 12h4M19 12h4'],
  // UI glyphs
  today: ['M4 4h16v16H4z', 'M8 12.5l2.8 2.8L16 9.5'],
  tasks: ['M9 6h12M9 12h12M9 18h12M3 6h2M3 12h2M3 18h2'],
  settings: ['M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0', 'M14 4v4M8 10v4M16 16v4'],
  check: ['M5 12.5l4.5 4.5L19 7.5'],
  plus: ['M12 5v14M5 12h14'],
  close: ['M6 6l12 12M18 6 6 18'],
  back: ['M15 5l-7 7 7 7'],
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, class: cls = '' }: { name: string; size?: number; class?: string }) {
  return (
    <svg
      class={`icon ${cls}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      {(PATHS[name] ?? []).map((d) => (
        <path d={d} />
      ))}
    </svg>
  );
}
