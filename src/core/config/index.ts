import Config from 'react-native-config';

export const API_BASE_URL =
  Config.API_BASE_URL ?? 'http://localhost:3000';

export const GOOGLE_WEB_CLIENT_ID =
  Config.GOOGLE_WEB_CLIENT_ID?.trim() ?? '';


export const TOKEN_KEYS = {
  accessToken: 'bero.access_token',
  refreshToken: 'bero.refresh_token',
  userId: 'bero.user_id',
  resumeSessionPromptDate: 'bero.resume_session_prompt_date',
} as const;
