import { useState } from 'preact/hooks';
import { Icon } from '../components/Icon';
import { TaskForm } from '../components/TaskForm';
import { ScreenHeader, Sheet } from '../components/ui';
import { AppData, CATEGORIES, CATEGORY_LABEL, Task, deleteTask, upsertTask } from '../logic';
import { update } from '../store';
import { go } from '../router';

export function Tasks({ data, today }: { data: AppData; today: string }) {
  const [editing, setEditing] = useState<Task | 'new' | null>(null);
  const groups = CATEGORIES.map((c) => ({ c, tasks: data.tasks.filter((t) => t.category === c) })).filter((g) => g.tasks.length);

  return (
    <main class="screen">
      <ScreenHeader title="Tasks" sub={`${data.tasks.length} ${data.tasks.length === 1 ? 'task' : 'tasks'}`} onSettings={() => go('settings')} />

      <section class="fade" style={{ animationDelay: '120ms' }}>
        <button class="btn btn-primary" onClick={() => setEditing('new')}>
          <Icon name="plus" size={20} />
          Add task
        </button>

        {groups.length === 0 && (
          <div class="empty">
            <p class="body">No tasks yet.</p>
            <p class="label">Add the things you want to earn EXP for: a workout, a budget check, the dishes.</p>
          </div>
        )}

        {groups.map((g) => (
          <div class="group">
            <h2 class="section-title">
              <Icon name={g.c} size={16} /> {CATEGORY_LABEL[g.c]}
            </h2>
            <ul class="list">
              {g.tasks.map((t) => (
                <li class="row">
                  <button class="row-hit" onClick={() => setEditing(t)} aria-label={`Edit ${t.name}`}>
                    <span class="row-main">
                      <span class="row-name">{t.name}</span>
                    </span>
                    <span class="row-exp">
                      <span class="num">{t.exp}</span>
                      <span class="exp-unit">EXP</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {editing && (
        <Sheet title={editing === 'new' ? 'New task' : 'Edit task'} onClose={() => setEditing(null)}>
          <TaskForm
            task={editing === 'new' ? undefined : editing}
            onSave={(t) => {
              update((d) => upsertTask(d, t));
              setEditing(null);
            }}
            onDelete={
              editing === 'new'
                ? undefined
                : () => {
                    update((d) => deleteTask(d, editing.id, today));
                    setEditing(null);
                  }
            }
          />
        </Sheet>
      )}
    </main>
  );
}
