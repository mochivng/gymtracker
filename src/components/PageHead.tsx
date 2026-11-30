import type { ReactNode } from 'react';
import { useStore } from '../lib/store';
import { IconBack } from './icons';

export function PageHead({ title, right, back = true, big }: { title: ReactNode; right?: ReactNode; back?: boolean; big?: boolean }) {
  const pop = useStore((s) => s.pop);
  return (
    <div className="page-head">
      {back && (
        <button className="icon-btn" onClick={pop} aria-label="Back" style={{ marginLeft: -10 }}>
          <IconBack />
        </button>
      )}
      {big ? <h1>{title}</h1> : <h2>{title}</h2>}
      {right}
    </div>
  );
}
