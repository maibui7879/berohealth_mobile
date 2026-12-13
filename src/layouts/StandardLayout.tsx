import type { ReactNode } from 'react';
import { BaseLayout } from './BaseLayout';
import type { LayoutActions } from './layout.types';

export function StandardLayout({ title, children, onBack, actions, leftActions }: { title: string; children: ReactNode; onBack?: () => void; actions?: LayoutActions; leftActions?: ReactNode }) {
  return <BaseLayout title={title} onBack={onBack} actions={actions} leftActions={leftActions}>{children}</BaseLayout>;
}
