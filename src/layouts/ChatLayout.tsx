import type { ReactNode } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StandardLayout } from './StandardLayout';
import type { LayoutActions } from './layout.types';
import { HeaderActions } from './components';

export function ChatLayout({ title, children, onBack, actions, onConversations }: { title: string; children: ReactNode; onBack: () => void; actions?: LayoutActions; onConversations?: () => void }) {
  return <SafeAreaView edges={['bottom']} className="flex-1 bg-[#F8FAF8]"><StandardLayout title={title} onBack={onBack} actions={actions} leftActions={onConversations ? <HeaderActions onConversations={onConversations} /> : undefined}>{children}</StandardLayout></SafeAreaView>;
}
