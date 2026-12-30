import crypto from 'node:crypto';
import { IDataRepository, hashPassword, verifyPassword } from '../repositories/store.js';
import { PublicUser, User } from '../types/domain.js';

const TOKEN_SECRET = process.env.AUTH_SECRET ?? 'caderno-de-rota-mvp-secret-2026';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface TokenPayload {
  sub: string;
  email: string;
  exp: number;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

export function signToken(user: User): string {
  const payload: TokenPayload = {
    sub: user.id,
    email: user.email,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, signature] = parts;
  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

export class AuthService {
  constructor(private readonly repo: IDataRepository) {}

  register(name: string, email: string, password: string): { user: PublicUser; token: string } {
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      throw new Error('Informe seu nome com pelo menos 2 caracteres.');
    }
    if (!normalizedEmail.includes('@') || !normalizedEmail.includes('.')) {
      throw new Error('Informe um e-mail válido.');
    }
    if (password.length < 6) {
      throw new Error('A senha deve ter pelo menos 6 caracteres.');
    }

    const existing = this.repo.findUserByEmail(normalizedEmail);
    if (existing) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }

    const user: User = {
      id: `usr_${crypto.randomUUID()}`,
      name: trimmedName,
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
    };

    this.repo.createUser(user);
    return { user: toPublicUser(user), token: signToken(user) };
  }

  login(email: string, password: string): { user: PublicUser; token: string } {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.repo.findUserByEmail(normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new Error('E-mail ou senha inválidos.');
    }
    return { user: toPublicUser(user), token: signToken(user) };
  }
}
