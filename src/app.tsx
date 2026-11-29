import { useEffect, useState } from 'preact/hooks';
import { Icon } from './components/Icon';
import { getDay, isComplete, markCelebrated } from './logic';
import { Route, go, useRoute } from './router';
import { DayComplete } from './screens/DayComplete';
import { Plan } from './screens/Plan';
import { Settings } from './screens/Settings';
import { Tasks } from './screens/Tasks';
import { Today } from './screens/Today';
import { Week } from './screens/Week';
import { update, useData, useToday } from './store';

const NAV: { route: Route; label: string; icon: string }[] = [
  { route: 'today', label: 'Today', icon: 'today' },
  { route: 'plan', label: 'Plan', icon: 'plan' },
  { route: 'week', label: 'Week', icon: 'week' },
  { route: 'tasks', label: 'Tasks', icon: 'tasks' },
];

export function App() {
  const data = useData();
  const today = useToday();
  const route = useRoute();
  const [celebrate, setCelebrate] = useState(false);

  const complete = isComplete(data, today, today);
  const celebrated = getDay(data, today, today).celebrated;

  // Show Day Complete once, a beat after the tick that hit the target so the glow and bar land first.
  useEffect(() => {
    if (!complete || celebrated) return;
    const id = setTimeout(() => {
      update((d) => markCelebrated(d, today, today));
      setCelebrate(true);
    }, 750);
    return () => clearTimeout(id);
  }, [complete, celebrated, today]);

  const props = { data, today };
  return (
    <div class="app">
      <div class="screen-wrap" key={route}>
        {route === 'today' && <Today {...props} />}
        {route === 'plan' && <Plan {...props} />}
        {route === 'week' && <Week {...props} />}
        {route === 'tasks' && <Tasks {...props} />}
        {route === 'settings' && <Settings {...props} />}
      </div>

      <nav class="nav" aria-label="Main">
        {NAV.map((n) => (
          <button class={`nav-btn ${route === n.route ? 'nav-on' : ''}`} aria-current={route === n.route ? 'page' : undefined} onClick={() => go(n.route)}>
            <Icon name={n.icon} size={22} />
            <span>{n.label}</span>
          </button>
        ))}
      </nav>

      {celebrate && <DayComplete data={data} today={today} onClose={() => setCelebrate(false)} />}
    </div>
  );
}
