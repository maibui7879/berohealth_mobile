import type { ReactNode } from 'react';

export type LayoutActions = {
  onChat?: () => void;
  onNotifications?: () => void;
  onConversations?: () => void;
  unreadCount?: number;
};

export type LayoutChildrenProps = {
  children: ReactNode;
};
