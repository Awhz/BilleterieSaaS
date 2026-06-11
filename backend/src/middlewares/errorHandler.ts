import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: any, req: Request, res: Response, next: NextFunction) {
  console.error('[Error Handler]:', err);

  const status = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';

  return res.status(status).json({
    error: message,
    details: err.details || null,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
}
