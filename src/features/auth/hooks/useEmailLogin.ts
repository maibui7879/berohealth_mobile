import { useCallback, useState } from 'react';
import { ApiError } from '../../../core/api';
import type { AuthTokens } from '../../../core/services/types';
import { authService } from '../services/auth.service';

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Đăng nhập thất bại. Vui lòng thử lại.';
}

export function useEmailLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = useCallback(
    async (email: string, password: string): Promise<AuthTokens | null> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!isValidEmail(cleanEmail)) {
        setError('Email không đúng định dạng.');
        return null;
      }
      if (password.length < 6) {
        setError('Mật khẩu phải có ít nhất 6 ký tự.');
        return null;
      }

      setLoading(true);
      setError(null);
      try {
        return await authService.login({ email: cleanEmail, password });
      } catch (loginError) {
        setError(errorMessage(loginError));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { login, loading, error };
}
