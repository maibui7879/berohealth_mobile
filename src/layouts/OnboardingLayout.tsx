import type { ReactNode } from 'react';
import { Screen } from '../components';

export function OnboardingLayout({ children }: { children: ReactNode }) {
  return <Screen className="bg-[#F8FAF8]">{children}</Screen>;
}
