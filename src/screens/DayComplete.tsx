import { useEffect, useRef } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { CountUp } from '../components/ui';
import { AppData, dayExp, getDay, streak, weekTotal } from '../logic';

/** Full-screen celebration shown once when today's target is hit. */
export function DayComplete({ data, today, onClose }: { data: AppData; today: string; onClose: () => void }) {
  const btn = useRef<HTMLButtonElement>(null);
  const exp = dayExp(data, today);
  const s = streak(data, today);
  const week = weekTotal(data, today);
  const tasks = getDay(data, today, today).done.length;

  useEffect(() => {
    const id = setTimeout(() => btn.current?.focus({ preventScroll: true }), 1200);
    return () => clearTimeout(id);
  }, []);

  return (
    <div class="complete" role="dialog" aria-modal="true" aria-label="Day complete">
      <div class="complete-glow" aria-hidden="true" />
      <div class="complete-inner">
        <h1 class="complete-title">
          <span class="fly fly-left" style={{ animationDelay: '100ms' }}>Day</span>
          <span class="fly fly-right complete-word" style={{ animationDelay: '250ms' }}>Complete</span>
        </h1>
        <p class="complete-exp fly fly-up" style={{ animationDelay: '600ms' }}>
          +<CountUp value={exp} from={0} duration={900} /> EXP
        </p>
        <ul class="complete-stats">
          <li class="row fade-up" style={{ animationDelay: '950ms' }}>
            <Icon name="streak" size={20} class="accent-icon" />
            <span class="body">Day streak</span>
            <span class="num stat-val">{s}</span>
          </li>
          <li class="row fade-up" style={{ animationDelay: '1100ms' }}>
            <Icon name="week" size={20} class="accent-icon" />
            <span class="body">This week</span>
            <span class="num stat-val">
              {week.toLocaleString('en-GB')}
              <span class="stat-of"> / {data.settings.weeklyTarget.toLocaleString('en-GB')}</span>
            </span>
          </li>
          <li class="row fade-up" style={{ animationDelay: '1250ms' }}>
            <Icon name="today" size={20} class="accent-icon" />
            <span class="body">Tasks done</span>
            <span class="num stat-val">{tasks}</span>
          </li>
        </ul>
        <p class="label fade" style={{ animationDelay: '1450ms' }}>Anything else today counts toward the week.</p>
        <button ref={btn} class="btn btn-primary fade" style={{ animationDelay: '1500ms' }} onClick={onClose}>
          Continue
        </button>
      </div>
    </div>
  );
}
