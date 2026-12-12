import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StandardLayout } from './StandardLayout';

export function ChatLayout({ title, children, onBack }: { title: string; children: ReactNode; onBack: () => void }) {
  return <SafeAreaView edges={['bottom']} className="flex-1 bg-[#F8FAF8]"><StandardLayout title={title} onBack={onBack}>{children}</StandardLayout></SafeAreaView>;
}
