import { useEffect, useState } from 'preact/hooks';

export type Route = 'today' | 'plan' | 'week' | 'tasks' | 'settings';
const ROUTES: Route[] = ['today', 'plan', 'week', 'tasks', 'settings'];

function read(): Route {
  const r = location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.includes(r) ? r : 'today';
}

export function go(r: Route) {
  location.hash = `/${r}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const h = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);
  return route;
}
