import { useCallback, useState } from 'react';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { ApiError } from '../../../core/api';
import { GOOGLE_WEB_CLIENT_ID } from '../../../core/config';
import type { AuthTokens } from '../../../core/services/types';
import { authService } from '../services/auth.service';

let configuredWebClientId: string | null = null;

function configureGoogleSignin() {
  const webClientId = GOOGLE_WEB_CLIENT_ID;
  if (!webClientId) {
    throw new Error(
      'Thiếu GOOGLE_WEB_CLIENT_ID trong file .env của ứng dụng.',
    );
  }

  if (configuredWebClientId !== webClientId) {
    GoogleSignin.configure({ webClientId });
    configuredWebClientId = webClientId;
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    return `${error.message} (${error.statusCode})`;
  }

  const nativeMessage =
    error instanceof Error || isErrorWithCode(error) ? error.message : '';
  if (nativeMessage.toLowerCase().includes('non-recoverable')) {
    return 'Đăng nhập Google chưa được cấu hình đúng trên thiết bị này. Vui lòng kiểm tra OAuth Android và SHA-1.';
  }

  if (isErrorWithCode(error)) {
    switch (error.code) {
      case statusCodes.SIGN_IN_CANCELLED:
        return 'Bạn đã hủy đăng nhập Google.';
      case statusCodes.IN_PROGRESS:
        return 'Đăng nhập Google đang diễn ra, vui lòng đợi.';
      case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
        return 'Thiết bị không hỗ trợ Google Play Services.';
      default:
        return error.message || 'Đăng nhập Google thất bại.';
    }
  }

  if (error instanceof Error) {
    if (error.message.toLowerCase().includes('non-recoverable')) {
      return 'Đăng nhập Google chưa được cấu hình đúng trên thiết bị này. Vui lòng dùng email/mật khẩu hoặc liên hệ quản trị viên.';
    }
    return error.message;
  }
  return 'Đăng nhập Google thất bại. Vui lòng thử lại.';
}

export function useGoogleLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signInWithGoogle = useCallback(
    async (): Promise<AuthTokens | null> => {
      setLoading(true);
      setError(null);

      try {
        configureGoogleSignin();
        await GoogleSignin.hasPlayServices({
          showPlayServicesUpdateDialog: true,
        });

        const response = await GoogleSignin.signIn();
        if (!isSuccessResponse(response)) return null;

        const idToken = response.data.idToken;
        if (!idToken) {
          throw new Error('Không lấy được ID token từ Google.');
        }

        return await authService.loginWithGoogle(idToken);
      } catch (loginError) {
        setError(getErrorMessage(loginError));
        return null;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { signInWithGoogle, loading, error };
}
