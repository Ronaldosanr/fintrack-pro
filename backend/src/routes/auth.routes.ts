import bcrypt from 'bcryptjs';
import { Request, Response, Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { db } from '../db/database';
import { authenticate } from '../middleware/auth';
import { getClientIp, logAudit } from '../services/audit.service';
import { JwtUserPayload, PublicUser, UserRole, UserRow } from '../types';

const router = Router();

function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.created_at,
  };
}

function generateToken(user: UserRow): string {
  const payload: JwtUserPayload = {
    userId: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  };

  return jwt.sign(payload, env.jwtSecret, { expiresIn: '8h' });
}

router.post('/register', (req: Request, res: Response) => {
  const { name, email, password } = req.body as {
    name?: string;
    email?: string;
    password?: string;
  };

  if (!name || !name.trim() || !email || !email.trim() || !password) {
    res.status(400).json({ error: 'Nome, e-mail e senha são obrigatórios.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail.includes('@')) {
    res.status(400).json({ error: 'Informe um endereço de e-mail válido.' });
    return;
  }

  if (password.length < 6) {
    res.status(400).json({ error: 'A senha deve conter pelo menos 6 caracteres.' });
    return;
  }

  const existing = db
    .prepare<[string], { id: number }>('SELECT id FROM users WHERE email = ?')
    .get(normalizedEmail);

  if (existing) {
    res.status(409).json({ error: 'Já existe uma conta cadastrada com este e-mail.' });
    return;
  }

  // Novos cadastros públicos recebem sempre o perfil padrão 'colaborador'
  const role: UserRole = 'colaborador';
  const passwordHash = bcrypt.hashSync(password, 10);

  const insertResult = db
    .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
    .run(name.trim(), normalizedEmail, passwordHash, role);

  const createdUser = db
    .prepare<[number | bigint], UserRow>('SELECT * FROM users WHERE id = ?')
    .get(insertResult.lastInsertRowid);

  if (!createdUser) {
    res.status(500).json({ error: 'Falha ao recuperar usuário recém-criado.' });
    return;
  }

  const token = generateToken(createdUser);

  logAudit({
    userId: createdUser.id,
    action: 'USER_REGISTER',
    entityType: 'user',
    entityId: createdUser.id,
    details: { email: createdUser.email, role: createdUser.role },
    ipAddress: getClientIp(req),
  });

  res.status(201).json({
    token,
    user: toPublicUser(createdUser),
  });
});

router.post('/login', (req: Request, res: Response) => {
  const { email, password } = req.body as {
    email?: string;
    password?: string;
  };

  if (!email || !password) {
    res.status(400).json({ error: 'E-mail e senha são obrigatórios.' });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = db
    .prepare<[string], UserRow>('SELECT * FROM users WHERE email = ?')
    .get(normalizedEmail);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    logAudit({
      userId: user ? user.id : null,
      action: 'USER_LOGIN_FAILED',
      entityType: 'user',
      entityId: user ? user.id : normalizedEmail,
      details: { email: normalizedEmail },
      ipAddress: getClientIp(req),
    });

    res.status(401).json({ error: 'Credenciais inválidas.' });
    return;
  }

  const token = generateToken(user);

  logAudit({
    userId: user.id,
    action: 'USER_LOGIN',
    entityType: 'user',
    entityId: user.id,
    details: { email: user.email, role: user.role },
    ipAddress: getClientIp(req),
  });

  res.json({
    token,
    user: toPublicUser(user),
  });
});

router.get('/me', authenticate, (req: Request, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Usuário não autenticado.' });
    return;
  }

  const user = db
    .prepare<[number], UserRow>('SELECT * FROM users WHERE id = ?')
    .get(req.user.userId);

  if (!user) {
    res.status(404).json({ error: 'Usuário não encontrado.' });
    return;
  }

  res.json({ user: toPublicUser(user) });
});

export default router;
