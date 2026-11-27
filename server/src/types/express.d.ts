import type { Role } from '@campus/shared';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
        name: string;
        email: string;
        doc?: any;
      };
    }
  }
}

export {};
