import { Icon } from '../components/Icon';
import { CountUp, Fly, ProgressBar, ScreenHeader, Stat, prettyDate } from '../components/ui';
import { AppData, dayExp, isComplete, streak, targetFor, weekKeys, weekTotal } from '../logic';
import { go } from '../router';

export function Week({ data, today }: { data: AppData; today: string }) {
  const keys = weekKeys(today, data.settings.weekStart);
  const total = weekTotal(data, today);
  const target = data.settings.weeklyTarget;
  const completeDays = keys.filter((k) => k <= today && isComplete(data, k, today)).length;
  const range = `${prettyDate(keys[0], { day: 'numeric', month: 'short' })} – ${prettyDate(keys[6], { day: 'numeric', month: 'short' })}`;

  return (
    <main class="screen">
      <ScreenHeader title="This week" sub={range} onSettings={() => go('settings')} />

      <section class="hero">
        <div class="hero-num">
          <Fly from="left" delay={80} class="big-exp">
            <CountUp value={total} from={0} />
          </Fly>
          <Fly from="right" delay={160} class="hero-target">
            / <span class="num">{target.toLocaleString('en-GB')}</span> EXP
          </Fly>
        </div>
        <ProgressBar value={total} max={target} label="Weekly EXP progress" />
        <p class={`hero-status fade ${total >= target ? 'is-complete' : ''}`} style={{ animationDelay: '240ms' }}>
          {total >= target ? 'Weekly target hit.' : `${(target - total).toLocaleString('en-GB')} EXP to the weekly target`}
        </p>
      </section>

      <section class="stats fade" style={{ animationDelay: '300ms' }}>
        <Stat icon="today" label="Days complete">
          <span class="num">{completeDays}</span>
          <span class="stat-of">/7</span>
        </Stat>
        <Stat icon="streak" label="Day streak">
          <span class="num">{streak(data, today)}</span>
        </Stat>
      </section>

      <section class="fade" style={{ animationDelay: '360ms' }}>
        <h2 class="section-title">Days</h2>
        <ul class="list">
          {keys.map((k) => {
            const exp = dayExp(data, k);
            const t = targetFor(data, k, today);
            const done = isComplete(data, k, today);
            const future = k > today;
            const over = exp - t;
            return (
              <li class={`row day-row ${future ? 'is-future' : ''} ${k === today ? 'is-today' : ''}`} data-day={k}>
                <span class="day-name">
                  <span class="h3">{prettyDate(k, { weekday: 'short' })}</span>
                  <span class="label">{k === today ? 'Today' : prettyDate(k, { day: 'numeric', month: 'short' })}</span>
                </span>
                <span class="day-bar">
                  <ProgressBar value={exp} max={t} label={`${prettyDate(k, { weekday: 'long' })} EXP`} />
                  {done && over > 0 && <span class="label over">+{over} over target</span>}
                </span>
                <span class="row-exp">
                  <span class={`num ${done ? 'accent' : ''}`}>{exp}</span>
                  {done ? <Icon name="check" size={16} class="accent-icon" /> : <span class="exp-unit">EXP</span>}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
