import express, { NextFunction, Request, Response } from 'express';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
//import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
//import path from 'path';
import pg from 'pg';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

//const adapter = new PrismaBetterSqlite3({ url: path.join(__dirname, '../../../packages/db/dev.db') });
//const prisma = new PrismaClient({ adapter });

function createPrisma(): PrismaClient {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is required');
  }
  const pool = new pg.Pool({ connectionString: url });
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

const prisma = createPrisma();
const app = express();
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-only-change-me';
const BCRYPT_ROUNDS = 10;

declare global {
  namespace Express {
    interface Request {
      authUserId?: number;
    }
  }
}

type JwtBody = { userId: number; email: string };

function signToken(userId: number, email: string): string {
  return jwt.sign({ userId, email } satisfies JwtBody, JWT_SECRET, { expiresIn: '7d' });
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const raw = header.slice('Bearer '.length).trim();
  if (!raw) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  try {
    const decoded = jwt.verify(raw, JWT_SECRET) as JwtBody;
    if (typeof decoded.userId !== 'number') {
      res.status(401).json({ error: 'Invalid token' });
      return;
    }
    req.authUserId = decoded.userId;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function userPublic(u: { id: number; email: string; displayName: string }) {
  return { id: u.id, email: u.email, displayName: u.displayName };
}

prisma.$connect().then(() => {
  console.log('Connected to the database');
}).catch((error: unknown) => {
  console.error('Error connecting to the database:', error);
  process.exit(1);
});

// GET / — health check for load balancer / Fly (200)
app.get('/', (_req: Request, res: Response) => {
  res.status(200).send('ok');
});

// POST /auth/register (201 | 400 | 409)
app.post('/auth/register', async (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const displayName = typeof req.body.displayName === 'string' ? req.body.displayName.trim() : '';

  if (!email || !password || !displayName) {
    res.status(400).json({ error: 'email, password, and displayName are required' });
    return;
  }
  if (password.length < 8) {
    res.status(400).json({ error: 'password must be at least 8 characters' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: { email, displayName, passwordHash },
    });
    const token = signToken(user.id, user.email);
    res.status(201).json({ token, user: userPublic(user) });
  } catch (e: unknown) {
    if (e && typeof e === 'object' && 'code' in e && (e as { code: string }).code === 'P2002') {
      res.status(409).json({ error: 'Email already registered' });
      return;
    }
    console.error('Registration error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /auth/login (200 | 400 | 401)
app.post('/auth/login', async (req: Request, res: Response) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ error: 'email and password are required' });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = signToken(user.id, user.email);
    res.status(200).json({ token, user: userPublic(user) });
  } catch (e) {
    console.error('Login error:', e);
    res.status(500).json({ error: 'Internal server error' });
  }
});

function tagsToString(tags: unknown): string {
  if (Array.isArray(tags)) {
    return tags.map(String).join(',');
  }
  if (typeof tags === 'string') {
    return tags;
  }
  return '';
}

// GET /posts (200)
app.get('/posts', async (_req: Request, res: Response) => {
  try {
    const allPosts = await prisma.post.findMany();
    res.status(200).json(allPosts);
  } catch (error) {
    console.error('Error fetching posts:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /posts/:id (200 | 404)
app.get('/posts/:id', async (req: Request, res: Response) => {
  try {
    const post = await prisma.post.findUnique({
      where: { id: Number(req.params.id) },
    });
    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    res.status(200).json(post);
  } catch (error) {
    console.error('Error fetching post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /posts (201 | 400 | 401)
app.post('/posts', requireAuth, async (req: Request, res: Response) => {
  const userId = req.authUserId!;
  const { title, body } = req.body;

  if (!title || !body) {
    res.status(400).json({ error: 'title and body are required' });
    return;
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      res.status(401).json({ error: 'User not found' });
      return;
    }

    const now = new Date();
    const date = `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`;
    const tags = tagsToString(req.body.tags);

    const createdPost = await prisma.post.create({
      data: {
        title,
        author: user.displayName,
        body,
        tags,
        date,
        userId: user.id,
      },
    });
    res.status(201).json(createdPost);
  } catch (error) {
    console.error('Error creating post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /posts/:id (200 | 401 | 403 | 404)
app.patch('/posts/:id', requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = req.authUserId!;

  try {
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(403).json({ error: 'You can only edit your own posts' });
      return;
    }

    const data: Record<string, string | boolean> = {};
    if (req.body.title !== undefined) data.title = req.body.title;
    if (req.body.body !== undefined) data.body = req.body.body;
    if (req.body.tags !== undefined) {
      data.tags = tagsToString(req.body.tags);
    }
    if (req.body.date !== undefined) data.date = req.body.date;
    if (req.body.published !== undefined) data.published = Boolean(req.body.published);

    const updatedPost = await prisma.post.update({
      where: { id },
      data,
    });
    res.status(200).json(updatedPost);
  } catch (error) {
    console.error('Error updating post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /posts/:id (204 | 401 | 403 | 404)
app.delete('/posts/:id', requireAuth, async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = req.authUserId!;

  try {
    const existing = await prisma.post.findUnique({ where: { id } });
    if (!existing) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }
    if (existing.userId !== userId) {
      res.status(403).json({ error: 'You can only delete your own posts' });
      return;
    }
    await prisma.post.delete({ where: { id } });
    res.status(204).end();
  } catch (error) {
    console.error('Error deleting post:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST ?? '0.0.0.0';

app.listen(PORT, HOST, () => {
  console.log(`API server listening on http://${HOST}:${PORT}`);
});
