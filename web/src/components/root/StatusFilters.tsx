import type { LucideIcon } from 'lucide-react';

interface Metric {
  label: string;
  count: number;
  icon: LucideIcon;
  hint: string;
}

const tones = [
  'bg-tint text-primary',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-rose-50 text-rose-700',
];

export function StatusFilters({
  items,
  active,
  onChange,
}: {
  items: Metric[];
  active: number;
  onChange: (index: number) => void;
}) {
  return (
    <div className="management-counts">
      {items.map(({ label, count, icon: Icon, hint }, index) => (
        <button
          key={label}
          type="button"
          aria-pressed={active === index}
          onClick={() => onChange(active === index ? 0 : index)}
          title={hint}
        >
          <span className={tones[index]}>
            <Icon size={17} />
          </span>
          <span>
            {label}
            <small>{hint}</small>
          </span>
          <strong>{count}</strong>
        </button>
      ))}
    </div>
  );
}
