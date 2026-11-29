import { TaskRow } from '../components/TaskRow';
import { CountUp, Fly, ProgressBar, ScreenHeader, prettyDate } from '../components/ui';
import { AppData, CATEGORIES, CATEGORY_LABEL, addDays, getDay, plannedExp, togglePlanned } from '../logic';
import { update } from '../store';
import { go } from '../router';
import { Icon } from '../components/Icon';

export function Plan({ data, today }: { data: AppData; today: string }) {
  const tomorrow = addDays(today, 1);
  const day = getDay(data, tomorrow, today);
  const planned = plannedExp(data, tomorrow, today);
  const target = data.settings.dailyTarget;
  const covered = planned >= target;
  const groups = CATEGORIES.map((c) => ({ c, tasks: data.tasks.filter((t) => t.category === c) })).filter((g) => g.tasks.length);

  return (
    <main class="screen">
      <ScreenHeader title="Plan tomorrow" sub={prettyDate(tomorrow)} onSettings={() => go('settings')} />

      <section class="hero">
        <div class="hero-num">
          <Fly from="left" delay={80} class="big-exp">
            <CountUp value={planned} from={0} />
          </Fly>
          <Fly from="right" delay={160} class="hero-target">
            / <span class="num">{target.toLocaleString('en-GB')}</span> EXP
          </Fly>
        </div>
        <ProgressBar value={planned} max={target} label="Planned EXP against daily target" />
        <p class={`hero-status fade ${covered ? 'is-complete' : ''}`} style={{ animationDelay: '240ms' }}>
          {covered ? `Covers the target${planned > target ? ` with ${planned - target} to spare` : ''}.` : `${target - planned} EXP short of the target`}
        </p>
        <p class="label fade" style={{ animationDelay: '280ms' }}>
          {day.planned.length} {day.planned.length === 1 ? 'task' : 'tasks'} picked
        </p>
      </section>

      <section class="fade" style={{ animationDelay: '340ms' }}>
        {groups.length === 0 ? (
          <div class="empty">
            <p class="body">No tasks yet.</p>
            <p class="label">Add the things that earn you EXP, then pick tomorrow's.</p>
            <button class="btn btn-primary" onClick={() => go('tasks')}>
              <Icon name="plus" size={20} />
              Add tasks
            </button>
          </div>
        ) : (
          groups.map((g) => (
            <div class="group">
              <h2 class="section-title">
                <Icon name={g.c} size={16} /> {CATEGORY_LABEL[g.c]}
              </h2>
              <ul class="list">
                {g.tasks.map((t) => (
                  <TaskRow
                    key={t.id}
                    kind="select"
                    name={t.name}
                    exp={t.exp}
                    category={t.category}
                    checked={day.planned.includes(t.id)}
                    onToggle={() => update((d) => togglePlanned(d, tomorrow, t.id, today))}
                  />
                ))}
              </ul>
            </div>
          ))
        )}
      </section>
    </main>
  );
}
