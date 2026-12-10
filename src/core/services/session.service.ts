import { getAccessToken, clearAuthTokens } from '../api';
import { usersService, type CurrentUser } from './users.service';
import { wellnessService, type OnboardingContext } from './wellness.service';

export const sessionService = {
  async restore(): Promise<CurrentUser | null> {
    if (!(await getAccessToken())) return null;

    try {
      return await usersService.getMe();
    } catch {
      await clearAuthTokens();
      return null;
    }
  },

  hasToken(): Promise<boolean> {
    return getAccessToken().then(Boolean);
  },

  async loadOnboardingContext(): Promise<OnboardingContext> {
    const [onboarding, consent] = await Promise.all([
      wellnessService.getOnboarding(),
      wellnessService.getConsent(),
    ]);
    const legal = consent.accepted ? null : await wellnessService.getLegal();
    return { onboarding, consent, legal };
  },
};
