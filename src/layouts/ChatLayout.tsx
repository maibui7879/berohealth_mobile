import type { ReactNode } from 'react';
import { StandardLayout } from './StandardLayout';

export function ChatLayout({ title, children, onBack }: { title: string; children: ReactNode; onBack: () => void }) {
  return <StandardLayout title={title} onBack={onBack}>{children}</StandardLayout>;
}
