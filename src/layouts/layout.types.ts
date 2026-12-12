import type { ReactNode } from 'react';

export type LayoutActions = {
  onChat?: () => void;
  onNotifications?: () => void;
  unreadCount?: number;
};

export type LayoutChildrenProps = {
  children: ReactNode;
};
