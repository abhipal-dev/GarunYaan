'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  X,
  User,
  Radio,
  KeyRound,
  ShieldCheck,
  Building2,
  CalendarDays,
  Phone,
  Globe,
  BadgeCheck,
  Hash,
  Tag,
  Users,
  Activity,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  Overview: User,
  Permissions: ShieldCheck,
  Licenses: KeyRound,
  Trackers: Radio,
  Tracker: Radio,
  Contact: User,
  Username: User,
  Company: Building2,
  Role: Users,
  Status: Activity,
  Phone,
  Country: Globe,
  Expiry: CalendarDays,
  Label: Tag,
  'Tracker ID': Hash,
  Fleet: Building2,
  Registered: CalendarDays,
  Plan: KeyRound,
  Allocated: Hash,
  Used: Radio,
  Available: BadgeCheck,
};
export function RecordDrawer({
  identity,
  initialTab,
  title,
  sections,
  close,
  children,
}: {
  identity?: ReactNode;
  initialTab?: string;
  title: string;
  sections: Record<string, ReactNode>;
  close: () => void;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState(initialTab ?? Object.keys(sections)[0]);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={identity ? 'record-modal' : 'drawer space-y-6'}
      onCancel={close}
      onClick={(e) => {
        if (
          e.target === ref.current &&
          (e.clientX < e.currentTarget.getBoundingClientRect().left ||
            e.clientX > e.currentTarget.getBoundingClientRect().right ||
            e.clientY < e.currentTarget.getBoundingClientRect().top ||
            e.clientY > e.currentTarget.getBoundingClientRect().bottom)
        )
          close();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        {identity}
        <h2 className="flex-1 text-xl font-bold break-all">{title}</h2>
        <button aria-label="Close details" className="quiet" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <div className="flex gap-2 flex-wrap">
        {Object.keys(sections).map((label) => {
          const Icon = icons[label];
          return (
            <button
              key={label}
              aria-pressed={tab === label}
              className={tab === label ? 'primary' : 'quiet'}
              onClick={() => setTab(label)}
            >
              {identity && Icon && <Icon size={16} />}
              {label}
            </button>
          );
        })}
      </div>
      <div key={tab} className="record-content text-sm">
        {sections[tab]}
      </div>
      <div className="flex gap-2 flex-wrap">{children}</div>
    </dialog>
  );
}

export function Fields({ items }: { items: Record<string, ReactNode> }) {
  return (
    <dl className="record-fields">
      {Object.entries(items).map(([label, value]) => {
        const Icon = icons[label] ?? Tag;
        return (
          <div key={label}>
            <Icon size={21} aria-hidden />
            <dt>{label}</dt>
            <dd>{value || (value === 0 ? 0 : '—')}</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function confirmChange(message: string) {
  return new Promise<boolean>((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'm-auto w-[90%] max-w-md rounded-2xl p-6 shadow-xl';
    const heading = document.createElement('h2');
    heading.className = 'font-bold text-lg';
    heading.textContent = 'Confirm change';
    dialog.setAttribute('aria-label', heading.textContent);
    const detail = document.createElement('p');
    detail.className = 'text-sm my-5';
    detail.textContent = message;
    const cancel = document.createElement('button');
    cancel.className = 'quiet';
    cancel.textContent = 'Cancel';
    cancel.onclick = () => dialog.close();
    const submit = document.createElement('button');
    submit.className = 'primary ms-2';
    submit.textContent = 'Confirm';
    submit.onclick = () => dialog.close('confirm');
    dialog.append(heading, detail, cancel, submit);
    document.body.append(dialog);
    dialog.onclose = () => {
      dialog.remove();
      resolve(dialog.returnValue === 'confirm');
    };
    dialog.showModal();
  });
}
