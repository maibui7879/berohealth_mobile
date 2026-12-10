export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  user_id: string;
}

export interface RegisterInput {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterRequestOtpInput {
  full_name: string;
  email: string;
  password: string;
}

export interface RegisterVerifyOtpInput {
  email: string;
  otp: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  email: string;
  otp: string;
  new_password: string;
}

export interface ChangePasswordInput {
  current_password: string;
  new_password: string;
}

export interface MessageResponse {
  message: string;
  code?: string;
}
