import AsyncStorage from '@react-native-async-storage/async-storage';
import type { UserProfile } from '../../../core/services';

export type LocalProfile = Pick<
  UserProfile,
  | 'full_name'
  | 'date_of_birth'
  | 'gender'
  | 'height_cm'
  | 'current_weight_kg'
  | 'goal_type'
  | 'diet_type'
  | 'activity_level'
  | 'occupation'
  | 'activity_habits'
  | 'medical_conditions'
  | 'blood_type'
>;

const storageKey = (userId: string) => `@berohealth/local-profile/${userId}`;

export const localProfileService = {
  async get(userId: string): Promise<LocalProfile | null> {
    const stored = await AsyncStorage.getItem(storageKey(userId));
    if (stored === null) return null;
    const parsed: unknown = JSON.parse(stored);
    if (typeof parsed !== 'object' || parsed === null) {
      throw new Error('Dữ liệu hồ sơ cục bộ không hợp lệ.');
    }
    const record = parsed as Record<string, unknown>;
    const validString = (key: string) =>
      record[key] === undefined || typeof record[key] === 'string';
    const validNumber = (key: string) =>
      record[key] === undefined ||
      (typeof record[key] === 'number' && Number.isFinite(record[key]));
    if (
      !validString('full_name') ||
      !validString('date_of_birth') ||
      !validString('gender') ||
      !validNumber('height_cm') ||
      !validNumber('current_weight_kg')
    ) {
      throw new Error('Dữ liệu hồ sơ cục bộ không hợp lệ.');
    }
    return {
      full_name: record.full_name as string | undefined,
      date_of_birth: record.date_of_birth as string | undefined,
      gender: record.gender as string | undefined,
      height_cm: record.height_cm as number | undefined,
      current_weight_kg: record.current_weight_kg as number | undefined,
    };
  },

  set(userId: string, profile: LocalProfile): Promise<void> {
    return AsyncStorage.setItem(storageKey(userId), JSON.stringify(profile));
  },
};
