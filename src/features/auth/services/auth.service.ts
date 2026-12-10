import { api, clearAuthTokens, saveAuthTokens } from '../../../core/api';
import type {
  AuthTokens,
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  MessageResponse,
  RegisterInput,
  RegisterRequestOtpInput,
  RegisterVerifyOtpInput,
  ResetPasswordInput,
} from '../../../core/services';

export const authService = {
  async register(dto: RegisterInput) {
    const tokens = await api.post<AuthTokens>('/auth/register', dto, false);
    await saveAuthTokens(tokens);
    return tokens;
  },
  async login(dto: LoginInput) {
    const tokens = await api.post<AuthTokens>('/auth/login', dto, false);
    await saveAuthTokens(tokens);
    return tokens;
  },
  async loginWithGoogle(idToken: string) {
    const tokens = await api.post<AuthTokens>('/auth/google/login', { token: idToken }, false);
    await saveAuthTokens(tokens);
    return tokens;
  },
  requestRegistrationOtp(dto: RegisterRequestOtpInput) {
    return api.post<MessageResponse>('/auth/register/request-otp', dto, false);
  },
  async verifyRegistrationOtp(dto: RegisterVerifyOtpInput) {
    const tokens = await api.post<AuthTokens>('/auth/register/verify-otp', dto, false);
    await saveAuthTokens(tokens);
    return tokens;
  },
  requestPasswordReset(dto: ForgotPasswordInput) {
    return api.post<MessageResponse>('/auth/forgot-password', dto, false);
  },
  resetPassword(dto: ResetPasswordInput) {
    return api.post<MessageResponse>('/auth/reset-password', dto, false);
  },
  changePassword(dto: ChangePasswordInput) {
    return api.post<MessageResponse>('/auth/change-password', dto);
  },
  async logout() {
    try {
      await api.post<MessageResponse>('/auth/logout');
    } finally {
      await clearAuthTokens();
    }
  },
};
