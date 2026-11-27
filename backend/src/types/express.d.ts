export type UserRole = 'CLIENT' | 'TECHNICIAN' | 'ADMIN';

export interface AuthContext {
  userId: string;
  role: UserRole;
  jti: string;
  name: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthContext;
    }
  }
}

export {};
