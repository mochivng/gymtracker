import type { ReactNode } from 'react';
import { IconX } from './icons';

export function Sheet({ title, onClose, children, right }: { title?: ReactNode; onClose: () => void; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2 className="grow">{title}</h2>
          {right}
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <IconX />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Menu({ items, onClose, title }: { title?: string; onClose: () => void; items: { label: string; danger?: boolean; onClick: () => void }[] }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div className="menu">
        {items.map((it) => (
          <button
            key={it.label}
            className={it.danger ? 'danger' : ''}
            onClick={() => {
              onClose();
              it.onClick();
            }}
          >
            {it.label}
          </button>
        ))}
      </div>
    </Sheet>
  );
}
