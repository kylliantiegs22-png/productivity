// Pure data model and rules. No DOM access here so it can be unit tested.

export const CATEGORIES = ['health', 'home', 'money', 'work', 'relationship'] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABEL: Record<Category, string> = {
  health: 'Health',
  home: 'Home',
  money: 'Money',
  work: 'Work',
  relationship: 'Relationship',
};

export interface Task {
  id: string;
  name: string;
  exp: number;
  category: Category;
}

/** A completed task, snapshotted so history survives later edits or deletes. */
export interface DoneEntry {
  id: string;
  name: string;
  exp: number;
  category: Category;
}

export interface DayRecord {
  planned: string[]; // task ids
  done: DoneEntry[];
  target: number; // daily target that applied to this day
  celebrated: boolean; // Day Complete screen already shown
}

export interface Settings {
  dailyTarget: number;
  weeklyTarget: number;
  weekStart: number; // 0 = Sunday ... 6 = Saturday
}

export interface AppData {
  version: 1;
  tasks: Task[];
  days: Record<string, DayRecord>;
  settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = { dailyTarget: 500, weeklyTarget: 3000, weekStart: 1 };

export function emptyData(): AppData {
  return { version: 1, tasks: [], days: {}, settings: { ...DEFAULT_SETTINGS } };
}

// ---------- dates (local time, keys are YYYY-MM-DD) ----------

export function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function weekStartKey(key: string, weekStart: number): string {
  const d = parseKey(key);
  const diff = (d.getDay() - weekStart + 7) % 7;
  return addDays(key, -diff);
}

export function weekKeys(key: string, weekStart: number): string[] {
  const start = weekStartKey(key, weekStart);
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

// ---------- day rules ----------

export function getDay(data: AppData, key: string, today: string): DayRecord {
  const rec = data.days[key];
  if (rec) return rec;
  return { planned: [], done: [], target: targetFor(data, key, today), celebrated: false };
}

/** Target for a day: past days keep the target they had; today and later follow settings. */
export function targetFor(data: AppData, key: string, today: string): number {
  if (key >= today) return data.settings.dailyTarget;
  return data.days[key]?.target ?? data.settings.dailyTarget;
}

export function dayExp(data: AppData, key: string): number {
  const rec = data.days[key];
  if (!rec) return 0;
  return rec.done.reduce((s, e) => s + e.exp, 0);
}

export function isComplete(data: AppData, key: string, today: string): boolean {
  const t = targetFor(data, key, today);
  return t > 0 && dayExp(data, key) >= t;
}

/** Completed days in a row. Today counts if complete; an unfinished today does not break the streak. */
export function streak(data: AppData, today: string): number {
  let key = isComplete(data, today, today) ? today : addDays(today, -1);
  let n = 0;
  while (isComplete(data, key, today)) {
    n++;
    key = addDays(key, -1);
  }
  return n;
}

/** Weekly total counts all EXP earned in the week containing `key`. */
export function weekTotal(data: AppData, key: string): number {
  return weekKeys(key, data.settings.weekStart).reduce((s, k) => s + dayExp(data, k), 0);
}

export function plannedExp(data: AppData, key: string, today: string): number {
  const rec = getDay(data, key, today);
  const byId = new Map(data.tasks.map((t) => [t.id, t]));
  return rec.planned.reduce((s, id) => s + (byId.get(id)?.exp ?? 0), 0);
}

// ---------- mutations (return new data) ----------

function withDay(data: AppData, key: string, today: string, fn: (d: DayRecord) => DayRecord): AppData {
  const cur = getDay(data, key, today);
  const next = fn({ ...cur, planned: [...cur.planned], done: [...cur.done] });
  if (key >= today) next.target = data.settings.dailyTarget;
  return { ...data, days: { ...data.days, [key]: next } };
}

export function togglePlanned(data: AppData, key: string, taskId: string, today: string): AppData {
  return withDay(data, key, today, (d) => {
    d.planned = d.planned.includes(taskId) ? d.planned.filter((x) => x !== taskId) : [...d.planned, taskId];
    return d;
  });
}

export function isDone(data: AppData, key: string, taskId: string): boolean {
  return !!data.days[key]?.done.some((e) => e.id === taskId);
}

/** Tick or untick a task for a day. Each task counts once per day. */
export function toggleDone(data: AppData, key: string, taskId: string, today: string): AppData {
  const task = data.tasks.find((t) => t.id === taskId);
  return withDay(data, key, today, (d) => {
    if (d.done.some((e) => e.id === taskId)) {
      d.done = d.done.filter((e) => e.id !== taskId);
    } else if (task) {
      d.done.push({ id: task.id, name: task.name, exp: task.exp, category: task.category });
    }
    return d;
  });
}

export function markCelebrated(data: AppData, key: string, today: string): AppData {
  return withDay(data, key, today, (d) => ({ ...d, celebrated: true }));
}

export function upsertTask(data: AppData, task: Task): AppData {
  const exists = data.tasks.some((t) => t.id === task.id);
  const tasks = exists ? data.tasks.map((t) => (t.id === task.id ? task : t)) : [...data.tasks, task];
  return { ...data, tasks };
}

/** Delete a task. Completed history keeps its snapshot; future plans drop it. */
export function deleteTask(data: AppData, taskId: string, today: string): AppData {
  const days: Record<string, DayRecord> = {};
  for (const [k, d] of Object.entries(data.days)) {
    days[k] = k >= today ? { ...d, planned: d.planned.filter((x) => x !== taskId) } : d;
  }
  return { ...data, tasks: data.tasks.filter((t) => t.id !== taskId), days };
}

export function updateSettings(data: AppData, s: Partial<Settings>, today: string): AppData {
  const settings = { ...data.settings, ...s };
  const days = { ...data.days };
  for (const k of Object.keys(days)) if (k >= today) days[k] = { ...days[k], target: settings.dailyTarget };
  return { ...data, settings, days };
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// ---------- backup ----------

export function exportJson(data: AppData): string {
  return JSON.stringify({ app: 'exp-productivity', ...data }, null, 2);
}

function isInt(n: unknown, min = 0): n is number {
  return typeof n === 'number' && Number.isFinite(n) && Math.floor(n) === n && n >= min;
}

/** Validate and normalise a backup. Throws with a readable message if invalid. */
export function importJson(text: string): AppData {
  let raw: any;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('This file is not a valid backup.');
  }
  if (!raw || typeof raw !== 'object' || raw.version !== 1 || !Array.isArray(raw.tasks) || typeof raw.days !== 'object' || !raw.settings) {
    throw new Error('This file is not a valid backup.');
  }
  const cat = (c: unknown): Category => {
    if (CATEGORIES.includes(c as Category)) return c as Category;
    throw new Error('Backup has an unknown category.');
  };
  const tasks: Task[] = raw.tasks.map((t: any) => {
    if (typeof t?.id !== 'string' || typeof t?.name !== 'string' || !isInt(t?.exp)) throw new Error('Backup has a broken task.');
    return { id: t.id, name: t.name, exp: t.exp, category: cat(t.category) };
  });
  const days: Record<string, DayRecord> = {};
  for (const [k, d] of Object.entries<any>(raw.days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !d || !Array.isArray(d.planned) || !Array.isArray(d.done)) throw new Error('Backup has a broken day.');
    days[k] = {
      planned: d.planned.filter((x: unknown) => typeof x === 'string'),
      done: d.done.map((e: any) => {
        if (typeof e?.id !== 'string' || typeof e?.name !== 'string' || !isInt(e?.exp)) throw new Error('Backup has a broken entry.');
        return { id: e.id, name: e.name, exp: e.exp, category: cat(e.category) };
      }),
      target: isInt(d.target) ? d.target : DEFAULT_SETTINGS.dailyTarget,
      celebrated: !!d.celebrated,
    };
  }
  const s = raw.settings;
  if (!isInt(s.dailyTarget, 1) || !isInt(s.weeklyTarget, 1) || !isInt(s.weekStart) || s.weekStart > 6) throw new Error('Backup has broken settings.');
  return { version: 1, tasks, days, settings: { dailyTarget: s.dailyTarget, weeklyTarget: s.weeklyTarget, weekStart: s.weekStart } };
}
