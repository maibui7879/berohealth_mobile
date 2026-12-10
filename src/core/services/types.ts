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
