import { useRef, useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { Fly } from '../components/ui';
import { AppData, exportJson, importJson, updateSettings } from '../logic';
import { setData, update } from '../store';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function TargetField({ label, value, onCommit }: { label: string; value: number; onCommit: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  const commit = () => {
    const n = Number(text);
    if (Number.isInteger(n) && n > 0 && n <= 1_000_000) onCommit(n);
    else setText(String(value));
  };
  return (
    <label class="field setting">
      <span class="body">{label}</span>
      <span class="setting-input">
        <input
          class="input input-num"
          inputMode="numeric"
          pattern="[0-9]*"
          value={text}
          onInput={(e) => setText(e.currentTarget.value.replace(/\D/g, ''))}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        />
        <span class="exp-unit">EXP</span>
      </span>
    </label>
  );
}

export function Settings({ data, today }: { data: AppData; today: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [pending, setPending] = useState<AppData | null>(null);

  const doExport = async () => {
    const json = exportJson(data);
    const name = `exp-backup-${today}.json`;
    const file = new File([json], name, { type: 'application/json' });
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'EXP backup' });
        setMsg('Backup ready. Save it somewhere safe, like Files or iCloud Drive.');
        return;
      }
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMsg('Backup downloaded.');
  };

  const onFile = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      setPending(importJson(await f.text()));
      setMsg('');
    } catch (err) {
      setMsg((err as Error).message);
    }
  };

  return (
    <main class="screen">
      <header class="screen-head">
        <div>
          <button class="back" onClick={() => history.length > 1 ? history.back() : (location.hash = '/today')}>
            <Icon name="back" size={20} /> Back
          </button>
          <h1 class="h1">
            <Fly from="left">Settings</Fly>
          </h1>
        </div>
      </header>

      <section class="fade" style={{ animationDelay: '120ms' }}>
        <h2 class="section-title">Targets</h2>
        <div class="list">
          <TargetField label="Daily target" value={data.settings.dailyTarget} onCommit={(n) => update((d) => updateSettings(d, { dailyTarget: n }, today))} />
          <TargetField label="Weekly target" value={data.settings.weeklyTarget} onCommit={(n) => update((d) => updateSettings(d, { weeklyTarget: n }, today))} />
        </div>
        <p class="label note">Changing the daily target applies from today. Past days keep the target they had.</p>
      </section>

      <section class="fade" style={{ animationDelay: '180ms' }}>
        <h2 class="section-title">Week starts on</h2>
        <div class="seg" role="radiogroup" aria-label="Week starts on">
          {WEEK_ORDER.map((i) => (
            <button role="radio" aria-checked={data.settings.weekStart === i} class={`seg-btn ${data.settings.weekStart === i ? 'seg-on' : ''}`} onClick={() => update((d) => updateSettings(d, { weekStart: i }, today))}>
              {DAYS[i]}
            </button>
          ))}
        </div>
      </section>

      <section class="fade" style={{ animationDelay: '240ms' }}>
        <h2 class="section-title">Backup</h2>
        <p class="label note">Your data lives only on this phone. Export a backup now and then.</p>
        <div class="btn-pair">
          <button class="btn btn-primary" onClick={doExport}>Export</button>
          <button class="btn btn-line" onClick={() => fileRef.current?.click()}>Import</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" class="visually-hidden" onChange={onFile} aria-label="Backup file" tabIndex={-1} />
        {pending && (
          <div class="confirm">
            <p class="body">
              Replace everything on this phone with this backup? It has {pending.tasks.length} tasks and {Object.keys(pending.days).length} days.
            </p>
            <div class="btn-pair">
              <button class="btn btn-ghost" onClick={() => setPending(null)}>Cancel</button>
              <button
                class="btn btn-primary"
                onClick={() => {
                  setData(pending);
                  setPending(null);
                  setMsg('Backup restored.');
                }}
              >
                Replace
              </button>
            </div>
          </div>
        )}
        {msg && <p class="body msg" role="status">{msg}</p>}
      </section>
    </main>
  );
}
