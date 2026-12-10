import AsyncStorage from '@react-native-async-storage/async-storage';

import { TOKEN_KEYS } from '../config';

// Fallback trong bộ nhớ để API client vẫn chạy được trong môi trường test.
const memoryStore = new Map<string, string>();

const get = async (key: string): Promise<string | null> => {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value !== null) {
      memoryStore.set(key, value);
      return value;
    }
  } catch {
    // Fallback về memory store khi native storage chưa sẵn sàng.
  }

  return memoryStore.get(key) ?? null;
};

const set = async (key: string, value: string): Promise<void> => {
  memoryStore.set(key, value);

  try {
    await AsyncStorage.setItem(key, value);
  } catch {
    // Không làm hỏng luồng đăng nhập nếu native storage tạm thời lỗi.
  }
};

const remove = async (key: string): Promise<void> => {
  memoryStore.delete(key);

  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // Fallback memory store đã được xoá ở trên.
  }
};

export const tokenStorage = {
  get,
  set,
  remove,
  clearAuth: async (): Promise<void> => {
    await Promise.all([
      remove(TOKEN_KEYS.accessToken),
      remove(TOKEN_KEYS.refreshToken),
      remove(TOKEN_KEYS.userId),
    ]);
  },
};
