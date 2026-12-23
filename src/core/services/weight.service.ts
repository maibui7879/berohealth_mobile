import { tokenStorage } from '../api/token-storage';
import { usersService } from './users.service';
import {
  wellnessService,
  type WellnessMeasurement,
} from './wellness.service';

export interface WeightPoint {
  date: string;
  weightKg: number;
}

const WEIGHT_PROMPT_KEY_PREFIX = 'bero.weight_prompt_date';

export function localDateIso(value = new Date()): string {
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(
    2,
    '0',
  )}-${String(value.getDate()).padStart(2, '0')}`;
}

export function formatWeightKg(value: number): string {
  return value.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
}

export function validateWeightInput(raw: string): {
  weightKg: number | null;
  error: string | null;
} {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) {
    return { weightKg: null, error: 'Vui lòng nhập cân nặng.' };
  }
  const weightKg = Number(normalized);
  if (!Number.isFinite(weightKg)) {
    return { weightKg: null, error: 'Cân nặng không hợp lệ.' };
  }
  if (weightKg < 1 || weightKg > 500) {
    return { weightKg: null, error: 'Cân nặng phải trong khoảng 1–500 kg.' };
  }
  return { weightKg: Math.round(weightKg * 10) / 10, error: null };
}

function validWeight(item: WellnessMeasurement): number | null {
  if (item.weight_kg === null || item.weight_kg === undefined) return null;
  const value = Number(item.weight_kg);
  return Number.isFinite(value) && value > 0 ? value : null;
}

function measuredDate(item: WellnessMeasurement): string {
  return typeof item.measured_date === 'string'
    ? item.measured_date.slice(0, 10)
    : '';
}

export function buildWeightSeries(
  measurements: WellnessMeasurement[],
): WeightPoint[] {
  const latestByDate = new Map<string, { weightKg: number; recordedAt: string }>();

  for (const item of measurements) {
    const date = measuredDate(item);
    const weightKg = validWeight(item);
    if (!date || weightKg === null) continue;
    const recordedAt =
      typeof item.recorded_at === 'string' ? item.recorded_at : '';
    const existing = latestByDate.get(date);
    if (!existing || recordedAt >= existing.recordedAt) {
      latestByDate.set(date, { weightKg, recordedAt });
    }
  }

  return Array.from(latestByDate.entries())
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, item]) => ({ date, weightKg: item.weightKg }));
}

export function latestWeightFromMeasurements(
  measurements: WellnessMeasurement[],
): number | null {
  return buildWeightSeries(measurements).at(-1)?.weightKg ?? null;
}

export async function getWeightOnDate(date: string): Promise<number | null> {
  const measurements = await wellnessService.getMeasurements({
    start_date: date,
    end_date: date,
  });
  return latestWeightFromMeasurements(measurements);
}

export async function saveTodayWeight(weightKg: number): Promise<void> {
  await usersService.updateProfile({ current_weight_kg: weightKg });
}

export function weightPromptKey(userId?: string | null): string {
  return `${WEIGHT_PROMPT_KEY_PREFIX}:${userId ?? 'guest'}`;
}

export async function hasHandledWeightPrompt(
  date: string,
  userId?: string | null,
): Promise<boolean> {
  return (await tokenStorage.get(weightPromptKey(userId))) === date;
}

export async function markWeightPromptHandled(
  date: string,
  userId?: string | null,
): Promise<void> {
  await tokenStorage.set(weightPromptKey(userId), date);
}
