import { useState } from 'preact/hooks';
import { CATEGORIES, CATEGORY_LABEL, Category, Task, newId } from '../logic';
import { Icon } from './Icon';

const QUICK_EXP = [25, 50, 100, 200, 300];

interface Props {
  task?: Task;
  onSave: (t: Task) => void;
  onDelete?: () => void;
  saveLabel?: string;
}

export function TaskForm({ task, onSave, onDelete, saveLabel = 'Save task' }: Props) {
  const [name, setName] = useState(task?.name ?? '');
  const [exp, setExp] = useState(task ? String(task.exp) : '');
  const [category, setCategory] = useState<Category | null>(task?.category ?? null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: Event) => {
    e.preventDefault();
    const n = name.trim();
    const x = Number(exp);
    if (!n) return setError('Give the task a name.');
    if (!Number.isInteger(x) || x <= 0 || x > 100000) return setError('EXP must be a whole number above 0.');
    if (!category) return setError('Pick a category.');
    onSave({ id: task?.id ?? newId(), name: n, exp: x, category });
  };

  return (
    <form class="form" onSubmit={submit} noValidate>
      <label class="field">
        <span class="label">Task</span>
        <input class="input" value={name} maxLength={60} placeholder="e.g. Gym session" onInput={(e) => setName(e.currentTarget.value)} autoComplete="off" />
      </label>

      <label class="field">
        <span class="label">EXP</span>
        <input class="input input-num" inputMode="numeric" pattern="[0-9]*" value={exp} placeholder="0" onInput={(e) => setExp(e.currentTarget.value.replace(/\D/g, ''))} />
      </label>
      <div class="chips" role="group" aria-label="Quick EXP">
        {QUICK_EXP.map((q) => (
          <button type="button" class={`chip ${Number(exp) === q ? 'chip-on' : ''}`} aria-pressed={Number(exp) === q} onClick={() => setExp(String(q))}>
            {q}
          </button>
        ))}
      </div>

      <div class="field">
        <span class="label">Category</span>
        <div class="cats" role="radiogroup" aria-label="Category">
          {CATEGORIES.map((c) => (
            <button type="button" role="radio" aria-checked={category === c} class={`cat ${category === c ? 'cat-on' : ''}`} onClick={() => setCategory(c)}>
              <Icon name={c} size={20} />
              <span>{CATEGORY_LABEL[c]}</span>
            </button>
          ))}
        </div>
      </div>

      {error && <p class="error" role="alert">{error}</p>}

      <button class="btn btn-primary" type="submit">{saveLabel}</button>

      {onDelete &&
        (confirmDelete ? (
          <div class="confirm">
            <p class="body">Delete this task? Days you already completed keep their EXP.</p>
            <div class="btn-pair">
              <button type="button" class="btn btn-ghost" onClick={() => setConfirmDelete(false)}>Keep</button>
              <button type="button" class="btn btn-danger" onClick={onDelete}>Delete</button>
            </div>
          </div>
        ) : (
          <button type="button" class="btn btn-ghost" onClick={() => setConfirmDelete(true)}>Delete task</button>
        ))}
    </form>
  );
}
