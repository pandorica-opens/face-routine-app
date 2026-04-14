import { auth } from '@/lib/auth';
import { toNextJsHandler } from 'better-auth/next-js';

export const { GET, POST } = toNextJsHandler(auth);

export const runtime = 'nodejs'; // Better Auth requires Node.js runtime (not Edge)
