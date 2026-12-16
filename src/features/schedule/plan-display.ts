import type { PlanStatus } from '../../core/services/nutrition.service';
import { localDate } from './hooks/useSchedule';

export const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
export const mealNames: Record<string, string> = {
  BREAKFAST: 'Bữa sáng',
  LUNCH: 'Bữa trưa',
  DINNER: 'Bữa tối',
  SNACK: 'Bữa phụ',
  PRE_WORKOUT: 'Bữa trước tập',
  POST_WORKOUT: 'Bữa sau tập',
};
export const planNames: Record<PlanStatus, string> = {
  ACTIVE: 'Đang theo',
  COMPLETED: 'Hoàn thành',
  ABANDONED: 'Đã bỏ',
};
export const goals: Record<string, string> = {
  LOSE_WEIGHT: 'Giảm cân',
  MAINTAIN: 'Duy trì cân nặng',
  GAIN_MUSCLE: 'Tăng cơ',
};
export const diets: Record<string, string> = {
  STANDARD: 'Tiêu chuẩn',
  VEGAN: 'Thuần chay',
  VEGETARIAN: 'Ăn chay',
  KETO: 'Keto',
  PALEO: 'Paleo',
  HALAL: 'Halal',
};

export function fromDate(value: string) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function shortDate(value: string) {
  const d = fromDate(value);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}
export function fullDate(value: string) {
  const d = fromDate(value);
  return `${String(d.getDate()).padStart(2, '0')}/${String(
    d.getMonth() + 1,
  ).padStart(2, '0')}/${d.getFullYear()}`;
}
export function daysBetween(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1;
}
export function amount(value: number | null | undefined, unit: string) {
  return typeof value === 'number' && Number.isFinite(value)
    ? `${Math.round(value).toLocaleString('vi-VN')} ${unit}`
    : `— ${unit}`;
}
export function message(reason: unknown, fallback: string) {
  return reason instanceof Error ? reason.message : fallback;
}
export function weekOf(date: string) {
  const start = fromDate(date);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return localDate(d);
  });
}
export function monthDays(date: string) {
  const d = fromDate(date);
  d.setDate(1);
  const start = fromDate(weekOf(localDate(d))[0]);
  return Array.from({ length: 42 }, (_, i) => {
    const item = new Date(start);
    item.setDate(start.getDate() + i);
    return localDate(item);
  });
}
