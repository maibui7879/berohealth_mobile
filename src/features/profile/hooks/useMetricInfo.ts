import { useMemo } from 'react';
import type { UserProfile } from '../../../core/services';

export type MetricInfoType = 'BMI' | 'BMR' | 'TDEE' | null;

export const BMR_FORMULAS = [
  {
    id: 'MIFFLIN_ST_JEOR',
    name: 'Mifflin–St Jeor',
    description: 'Nam: 10×kg + 6,25×cm − 5×tuổi + 5\nNữ: 10×kg + 6,25×cm − 5×tuổi − 161',
  },
  {
    id: 'HARRIS_BENEDICT',
    name: 'Harris–Benedict',
    description: 'Nam: 66,47 + 13,75×kg + 5×cm − 6,76×tuổi\nNữ: 655,10 + 9,56×kg + 1,85×cm − 4,68×tuổi',
  },
  {
    id: 'ROZA_SHIZGAL',
    name: 'Roza–Shizgal',
    description: 'Nam: 88,36 + 13,40×kg + 4,80×cm − 5,68×tuổi\nNữ: 447,59 + 9,25×kg + 3,10×cm − 4,33×tuổi',
  },
] as const;

export const ACTIVITY_FACTORS = [
  { id: 'SEDENTARY', name: 'Ít', detail: 'Ngồi nhiều, ít tập', factor: '1,2' },
  { id: 'LIGHT', name: 'Nhẹ', detail: '1–3 buổi tập mỗi tuần', factor: '1,375' },
  { id: 'MODERATE', name: 'Vừa', detail: '3–5 buổi tập mỗi tuần', factor: '1,55' },
  { id: 'ACTIVE', name: 'Nhiều', detail: '6–7 buổi tập mỗi tuần', factor: '1,725' },
] as const;

export function useMetricInfo(metric: MetricInfoType, profile?: UserProfile | null) {
  return useMemo(() => {
    const value = metric === 'BMI'
      ? profile?.bmi == null ? '—' : String(profile.bmi)
      : metric === 'BMR'
        ? profile?.bmr == null ? '—' : `${Math.round(profile.bmr).toLocaleString('vi-VN')} kcal/ngày`
        : profile?.tdee == null ? '—' : `${Math.round(profile.tdee).toLocaleString('vi-VN')} kcal/ngày`;

    return {
      value,
      activeBmrFormula: profile?.bmr_formula ?? 'MIFFLIN_ST_JEOR',
      activityLevel: profile?.activity_level,
    };
  }, [metric, profile]);
}
