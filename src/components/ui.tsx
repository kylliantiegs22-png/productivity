import { ComponentChildren } from 'preact';
import { createPortal } from 'preact/compat';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './Icon';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Number that counts from its previous value to the new one, easing to a soft stop. */
export function CountUp({ value, duration = 700, from }: { value: number; duration?: number; from?: number }) {
  const [shown, setShown] = useState(from ?? value);
  const shownRef = useRef(from ?? value);
  useEffect(() => {
    const start = shownRef.current;
    if (start === value) return;
    const dur = reducedMotion() ? 200 : duration;
    const t0 = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.round(start + (value - start) * eased);
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span class="num">{shown.toLocaleString('en-GB')}</span>;
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  const [w, setW] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setW(pct));
    return () => cancelAnimationFrame(id);
  }, [pct]);
  return (
    <div class={`bar ${pct >= 100 ? 'bar-full' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <div class="bar-fill" style={{ width: `${w}%` }} />
    </div>
  );
}

/** Big-moment text that flies in from a side (fades instead under reduce motion). */
export function Fly({ from = 'left', delay = 0, children, class: cls = '' }: { from?: 'left' | 'right' | 'up'; delay?: number; children: ComponentChildren; class?: string }) {
  return (
    <span class={`fly fly-${from} ${cls}`} style={{ animationDelay: `${delay}ms` }}>
      {children}
    </span>
  );
}

export function ScreenHeader({ title, sub, onSettings }: { title: string; sub?: string; onSettings?: () => void }) {
  return (
    <header class="screen-head">
      <div>
        <h1 class="h1">
          <Fly from="left">{title}</Fly>
        </h1>
        {sub && <p class="label fade" style={{ animationDelay: '120ms' }}>{sub}</p>}
      </div>
      {onSettings && (
        <button class="icon-btn" aria-label="Settings" onClick={onSettings}>
          <Icon name="settings" />
        </button>
      )}
    </header>
  );
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ComponentChildren }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return createPortal(
    <div class="sheet" role="dialog" aria-modal="true" aria-label={title}>
      <div class="sheet-head">
        <h2 class="h2">{title}</h2>
        <button class="icon-btn" aria-label="Close" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <div class="sheet-body">{children}</div>
    </div>,
    document.body,
  );
}

export function Stat({ icon, label, children }: { icon: string; label: string; children: ComponentChildren }) {
  return (
    <div class="stat">
      <Icon name={icon} size={20} class="accent-icon" />
      <div>
        <div class="stat-val">{children}</div>
        <div class="label">{label}</div>
      </div>
    </div>
  );
}

export function prettyDate(key: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', opts);
}
