import type { ReactNode } from 'react';
import { Screen } from '../components';

export function AuthLayout({ children }: { children: ReactNode }) {
  return <Screen className="bg-[#FAFAF8]">{children}</Screen>;
}
