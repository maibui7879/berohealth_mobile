import type { ReactNode } from 'react';
import { Screen } from '../components';

export function FullscreenActionLayout({ children }: { children: ReactNode }) {
  return <Screen edges={['top', 'bottom']} className="bg-[#F8FAF8]">{children}</Screen>;
}
