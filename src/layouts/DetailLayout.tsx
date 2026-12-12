import type { ReactNode } from 'react';
import { StandardLayout } from './StandardLayout';
import type { LayoutActions } from './layout.types';

export function DetailLayout({ title, children, onBack, actions }: { title: string; children: ReactNode; onBack: () => void; actions?: LayoutActions }) {
  return <StandardLayout title={title} onBack={onBack} actions={actions}>{children}</StandardLayout>;
}
