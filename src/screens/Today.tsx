import { useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { TaskForm } from '../components/TaskForm';
import { TaskRow } from '../components/TaskRow';
import { CountUp, Fly, ProgressBar, ScreenHeader, Sheet, Stat, prettyDate } from '../components/ui';
import { AppData, Category, dayExp, getDay, isComplete, streak, targetFor, toggleDone, upsertTask, weekTotal } from '../logic';
import { update } from '../store';
import { go } from '../router';

interface Row {
  id: string;
  name: string;
  exp: number;
  category: Category;
  done: boolean;
  unplanned: boolean;
}

export function Today({ data, today }: { data: AppData; today: string }) {
  const [logOpen, setLogOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const day = getDay(data, today, today);
  const exp = dayExp(data, today);
  const target = targetFor(data, today, today);
  const complete = isComplete(data, today, today);
  const doneIds = new Set(day.done.map((e) => e.id));
  const byId = new Map(data.tasks.map((t) => [t.id, t]));

  const rows: Row[] = [];
  for (const id of day.planned) {
    const t = byId.get(id);
    const snap = day.done.find((e) => e.id === id);
    const src = snap ?? t;
    if (src) rows.push({ id, name: src.name, exp: src.exp, category: src.category, done: doneIds.has(id), unplanned: false });
  }
  for (const e of day.done) if (!day.planned.includes(e.id)) rows.push({ ...e, done: true, unplanned: true });

  const listed = new Set(rows.map((r) => r.id));
  const loggable = data.tasks.filter((t) => !listed.has(t.id));
  const tick = (id: string) => update((d) => toggleDone(d, today, id, today));
  const left = Math.max(0, target - exp);

  return (
    <main class="screen">
      <ScreenHeader title="Today" sub={prettyDate(today)} onSettings={() => go('settings')} />

      <section class="hero">
        <div class="hero-num">
          <Fly from="left" delay={80} class="big-exp">
            <CountUp value={exp} from={0} />
          </Fly>
          <Fly from="right" delay={160} class="hero-target">
            / <span class="num">{target.toLocaleString('en-GB')}</span> EXP
          </Fly>
        </div>
        <ProgressBar value={exp} max={target} label="Daily EXP progress" />
        <p class={`hero-status fade ${complete ? 'is-complete' : ''}`} style={{ animationDelay: '240ms' }}>
          {complete ? 'Day complete. The rest is yours.' : `${left} EXP to go`}
        </p>
      </section>

      <section class="stats fade" style={{ animationDelay: '300ms' }}>
        <Stat icon="streak" label="Day streak">
          <CountUp value={streak(data, today)} />
        </Stat>
        <Stat icon="week" label={`Week of ${data.settings.weeklyTarget.toLocaleString('en-GB')}`}>
          <CountUp value={weekTotal(data, today)} />
        </Stat>
      </section>

      <section class="fade" style={{ animationDelay: '360ms' }}>
        <h2 class="section-title">Tasks</h2>
        {rows.length === 0 ? (
          <div class="empty">
            <p class="body">Nothing planned for today.</p>
            <p class="label">Log what you do as you go, or plan tomorrow tonight.</p>
          </div>
        ) : (
          <ul class="list">
            {rows.map((r) => (
              <TaskRow key={r.id} name={r.name} exp={r.exp} category={r.category} checked={r.done} onToggle={() => tick(r.id)} tag={r.unplanned ? 'Unplanned' : undefined} />
            ))}
          </ul>
        )}
        <button class="btn btn-line" onClick={() => setLogOpen(true)}>
          <Icon name="plus" size={20} />
          Log an unplanned task
        </button>
      </section>

      {logOpen && (
        <Sheet
          title={creating ? 'New task' : 'Log a task'}
          onClose={() => {
            setLogOpen(false);
            setCreating(false);
          }}
        >
          {creating ? (
            <TaskForm
              saveLabel="Save and log"
              onSave={(t) => {
                update((d) => toggleDone(upsertTask(d, t), today, t.id, today));
                setCreating(false);
                setLogOpen(false);
              }}
            />
          ) : (
            <>
              {loggable.length > 0 ? (
                <ul class="list">
                  {loggable.map((t) => (
                    <TaskRow
                      key={t.id}
                      name={t.name}
                      exp={t.exp}
                      category={t.category}
                      checked={false}
                      onToggle={() => {
                        tick(t.id);
                        setLogOpen(false);
                      }}
                    />
                  ))}
                </ul>
              ) : (
                <p class="body empty">Every task is already on today's list.</p>
              )}
              <button class="btn btn-line" onClick={() => setCreating(true)}>
                <Icon name="plus" size={20} />
                New task
              </button>
            </>
          )}
        </Sheet>
      )}
    </main>
  );
}
