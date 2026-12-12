import type { ReactNode } from 'react';
import { Screen } from '../components';

export function AuthLayout({ children }: { children: ReactNode }) {
  return <Screen className="bg-[#F8FAF8]">{children}</Screen>;
}
