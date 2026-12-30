import { NextFunction, Request, Response } from 'express';
import { IDataRepository } from '../repositories/store.js';
import { toPublicUser, verifyToken } from '../services/authService.js';
import { PublicUser } from '../types/domain.js';

export interface AuthenticatedRequest extends Request {
  user?: PublicUser;
}

export function createAuthMiddleware(repo: IDataRepository) {
  function attachUser(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const payload = verifyToken(token);
      if (payload) {
        const user = repo.findUserById(payload.sub);
        if (user) {
          req.user = toPublicUser(user);
        }
      }
    }
    next();
  }

  function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    if (!req.user) {
      res.status(401).json({
        error: 'Crie uma conta ou faça login para salvar seus dados no Caderno de Rota.',
        requiresAuth: true,
      });
      return;
    }
    next();
  }

  return { attachUser, requireAuth };
}
