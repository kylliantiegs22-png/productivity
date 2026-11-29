import { useEffect, useRef, useState } from 'preact/hooks';
import { CATEGORY_LABEL, Category } from '../logic';
import { Icon } from './Icon';

interface Props {
  name: string;
  exp: number;
  category: Category;
  checked: boolean;
  onToggle: () => void;
  tag?: string;
  kind?: 'check' | 'select';
}

/** A tickable task line. Ticking triggers a short glow on the row. */
export function TaskRow({ name, exp, category, checked, onToggle, tag, kind = 'check' }: Props) {
  const [glow, setGlow] = useState(false);
  const prev = useRef(checked);
  useEffect(() => {
    if (checked && !prev.current) {
      setGlow(true);
      const id = setTimeout(() => setGlow(false), 900);
      prev.current = checked;
      return () => clearTimeout(id);
    }
    prev.current = checked;
  }, [checked]);

  return (
    <li class={`row task-row ${checked ? 'is-checked' : ''} ${glow ? 'glow' : ''}`}>
      <button class="row-hit" role="checkbox" aria-checked={checked} onClick={onToggle} aria-label={`${name}, ${exp} EXP`}>
        <span class={`box ${kind === 'select' ? 'box-select' : ''}`}>{checked && <Icon name="check" size={18} />}</span>
        <span class="row-main">
          <span class="row-name">{name}</span>
          {kind === 'check' && <span class="row-meta">
            <Icon name={category} size={14} />
            {CATEGORY_LABEL[category]}
            {tag && <span class="mini-tag">{tag}</span>}
          </span>}
        </span>
        <span class="row-exp">
          <span class="num">{exp}</span>
          <span class="exp-unit">EXP</span>
        </span>
      </button>
    </li>
  );
}
