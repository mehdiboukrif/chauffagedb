import { Request, Response, NextFunction } from 'express';

// Simple admin authentication middleware
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

export interface AdminRequest extends Request {
  isAdmin?: boolean;
}

export const authenticateAdmin = (req: AdminRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Token requis' });
  }

  const token = authHeader.substring(7);
  
  // Simple token validation (just check if it matches our expected format)
  if (token === Buffer.from(ADMIN_PASSWORD).toString('base64')) {
    req.isAdmin = true;
    next();
  } else {
    res.status(401).json({ message: 'Token invalide' });
  }
};

export const generateAdminToken = (password: string): string | null => {
  if (password === ADMIN_PASSWORD) {
    return Buffer.from(password).toString('base64');
  }
  return null;
};