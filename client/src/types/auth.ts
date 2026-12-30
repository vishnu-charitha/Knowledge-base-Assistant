export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
}

export interface ValidationErrorItem {
  msg: string;
  path?: string;
}

export interface ApiErrorResponse {
  message?: string;
  errors?: ValidationErrorItem[];
}
