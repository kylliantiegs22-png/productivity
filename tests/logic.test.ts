import { describe, expect, it } from 'vitest';
import {
  AppData, addDays, dayExp, deleteTask, emptyData, exportJson, importJson, isComplete, markCelebrated,
  plannedExp, streak, toggleDone, togglePlanned, updateSettings, upsertTask, weekKeys, weekStartKey, weekTotal,
} from '../src/logic';

const T = '2026-11-29'; // a Sunday

function seed(): AppData {
  let d = emptyData();
  d = upsertTask(d, { id: 'a', name: 'Gym', exp: 300, category: 'health' });
  d = upsertTask(d, { id: 'b', name: 'Budget', exp: 250, category: 'money' });
  d = upsertTask(d, { id: 'c', name: 'Dishes', exp: 50, category: 'home' });
  return d;
}

describe('dates', () => {
  it('adds days across months', () => {
    expect(addDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('finds week start for Monday and Sunday starts', () => {
    expect(weekStartKey(T, 1)).toBe('2026-11-23');
    expect(weekStartKey(T, 0)).toBe('2026-11-29');
    expect(weekKeys(T, 1)).toHaveLength(7);
  });
});

describe('days', () => {
  it('plans and sums planned EXP', () => {
    let d = seed();
    const tom = addDays(T, 1);
    d = togglePlanned(d, tom, 'a', T);
    d = togglePlanned(d, tom, 'b', T);
    expect(plannedExp(d, tom, T)).toBe(550);
    d = togglePlanned(d, tom, 'b', T);
    expect(plannedExp(d, tom, T)).toBe(300);
  });

  it('ticks once per day and completes at target', () => {
    let d = seed();
    d = toggleDone(d, T, 'a', T);
    expect(isComplete(d, T, T)).toBe(false);
    d = toggleDone(d, T, 'b', T);
    expect(dayExp(d, T)).toBe(550);
    expect(isComplete(d, T, T)).toBe(true);
    d = toggleDone(d, T, 'b', T); // untick
    expect(dayExp(d, T)).toBe(300);
  });

  it('keeps history after a task is edited or deleted', () => {
    let d = seed();
    d = toggleDone(d, T, 'a', T);
    d = upsertTask(d, { id: 'a', name: 'Gym', exp: 10, category: 'health' });
    expect(dayExp(d, T)).toBe(300);
    d = togglePlanned(d, addDays(T, 1), 'a', T);
    d = deleteTask(d, 'a', T);
    expect(dayExp(d, T)).toBe(300);
    expect(d.days[addDays(T, 1)].planned).toEqual([]);
  });

  it('past days keep their target when settings change', () => {
    let d = seed();
    const y = addDays(T, -1);
    d = toggleDone(d, y, 'a', y);
    d = toggleDone(d, y, 'b', y); // 550 vs 500, complete
    d = updateSettings(d, { dailyTarget: 1000 }, T);
    expect(isComplete(d, y, T)).toBe(true);
    expect(d.settings.dailyTarget).toBe(1000);
  });
});

describe('streak', () => {
  it('counts consecutive complete days and resets on a miss', () => {
    let d = seed();
    for (const off of [-4, -2, -1]) {
      const k = addDays(T, off);
      d = toggleDone(d, k, 'a', k);
      d = toggleDone(d, k, 'b', k);
    }
    expect(streak(d, T)).toBe(2); // -3 missed, today unfinished does not break
    d = toggleDone(d, T, 'a', T);
    d = toggleDone(d, T, 'b', T);
    expect(streak(d, T)).toBe(3);
  });
});

describe('week', () => {
  it('sums all EXP in the week, including EXP over the daily target', () => {
    let d = seed();
    const mon = '2026-11-23';
    for (const id of ['a', 'b', 'c']) d = toggleDone(d, mon, id, mon); // 600, 100 over
    d = toggleDone(d, T, 'c', T);
    expect(weekTotal(d, T)).toBe(650);
    d = updateSettings(d, { weekStart: 0 }, T); // week now starts Sunday the 29th
    expect(weekTotal(d, T)).toBe(50);
  });
});

describe('backup', () => {
  it('round-trips export and import', () => {
    let d = seed();
    d = togglePlanned(d, addDays(T, 1), 'c', T);
    d = toggleDone(d, T, 'a', T);
    d = markCelebrated(d, T, T);
    d = updateSettings(d, { weeklyTarget: 2500, weekStart: 0 }, T);
    expect(importJson(exportJson(d))).toEqual(d);
  });
  it('rejects broken files', () => {
    expect(() => importJson('nope')).toThrow();
    expect(() => importJson('{"version":2}')).toThrow();
    expect(() => importJson(JSON.stringify({ ...emptyData(), tasks: [{ id: 'x', name: 'y', exp: -1, category: 'home' }] }))).toThrow();
  });
});
