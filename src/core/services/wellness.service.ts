import { api } from '../api';

export type WellnessModule = 'nutrition' | 'water' | 'workout' | 'community';
export type BmrFormula = 'MIFFLIN_ST_JEOR' | 'HARRIS_BENEDICT' | 'ROZA_SHIZGAL';

export interface OnboardingMetrics {
  age: number | null;
  bmr: number | null;
  tdee: number | null;
  daily_kcal_target: number | null;
  daily_water_target: number | null;
  bmr_formula: BmrFormula;
  hydration_requires_professional_advice: boolean;
}

export interface OnboardingStatus {
  enabled_modules: WellnessModule[];
  missing_fields: Partial<Record<WellnessModule, string[]>>;
  metrics: OnboardingMetrics;
  disclaimer: string;
}

export interface ConsentStatus {
  current_version: string;
  accepted: boolean;
  history: { version: string; accepted_at: string }[];
}

export interface LegalDocuments {
  version: string;
  medical_disclaimer: string;
  terms: string;
  privacy: string;
}

export interface OnboardingContext {
  onboarding: OnboardingStatus;
  consent: ConsentStatus;
  legal: LegalDocuments | null;
}

export const wellnessService = {
  getOnboarding: () => api.get<OnboardingStatus>('/wellness/onboarding'),
  getConsent: () => api.get<ConsentStatus>('/wellness/consent'),
  getLegal: () => api.get<LegalDocuments>('/legal', false),
  acceptConsent: (version: string) =>
    api.post<ConsentStatus>('/wellness/consent', { version, accepted: true }),
};
