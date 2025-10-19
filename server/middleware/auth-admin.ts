import { Request, Response, NextFunction } from 'express';
import { randomBytes, createHash, timingSafeEqual } from 'crypto';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_PASSWORD) {
  console.error('CRITICAL: ADMIN_PASSWORD environment variable is not set!');
  console.error('Admin authentication will not work. Please set ADMIN_PASSWORD in your environment.');
}

export interface AdminRequest extends Request {
  isAdmin?: boolean;
}

// Store active session tokens (in production, use Redis or database)
const activeSessions = new Map<string, { expires: number }>();

// Clean expired sessions every hour
setInterval(() => {
  const now = Date.now();
  const tokensToDelete: string[] = [];
  activeSessions.forEach((session, token) => {
    if (session.expires < now) {
      tokensToDelete.push(token);
    }
  });
  tokensToDelete.forEach(token => activeSessions.delete(token));
}, 3600000);

export const authenticateAdmin = (req: AdminRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token requis' });
  }

  const token = authHeader.substring(7);
  const session = activeSessions.get(token);
  
  if (!session || session.expires < Date.now()) {
    if (session) activeSessions.delete(token);
    return res.status(401).json({ message: 'Token invalide ou expiré' });
  }

  req.isAdmin = true;
  next();
};

export const generateAdminToken = (password: string): string | null => {
  if (!ADMIN_PASSWORD) {
    return null;
  }

  // Hash both passwords for constant-time comparison
  const providedHash = createHash('sha256').update(password).digest();
  const expectedHash = createHash('sha256').update(ADMIN_PASSWORD).digest();
  
  // Use timing-safe comparison to prevent timing attacks
  if (providedHash.length !== expectedHash.length || !timingSafeEqual(providedHash, expectedHash)) {
    return null;
  }

  // Generate cryptographically secure random token
  const token = randomBytes(32).toString('hex');
  
  // Token expires in 24 hours
  activeSessions.set(token, {
    expires: Date.now() + 24 * 60 * 60 * 1000
  });

  return token;
};

export const revokeAdminToken = (token: string): void => {
  activeSessions.delete(token);
};