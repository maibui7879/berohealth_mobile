import type { ReactNode } from 'react';
import { BaseLayout } from './BaseLayout';
import type { LayoutActions } from './layout.types';

export function StandardLayout({ title, children, onBack, actions }: { title: string; children: ReactNode; onBack?: () => void; actions?: LayoutActions }) {
  return <BaseLayout title={title} onBack={onBack} actions={actions}>{children}</BaseLayout>;
}
