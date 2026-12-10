import { api, clearAuthTokens, saveAuthTokens } from '../../../core/api';
import type { AuthTokens, LoginInput, RegisterInput } from '../../../core/services';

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
  async logout() {
    await clearAuthTokens();
  },
};
