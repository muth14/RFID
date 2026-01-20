import { Request, Response, NextFunction } from 'express';

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  res.status(404).json({
    success: false,
    error: {
      message: `Route ${req.method} ${req.originalUrl} not found`,
      code: 'ROUTE_NOT_FOUND',
      statusCode: 404,
      availableRoutes: [
        'GET /health',
        'GET /api',
        'POST /api/auth/login',
        'POST /api/auth/register',
        'GET /api/boxes',
        'POST /api/boxes',
        'GET /api/deliveries',
        'POST /api/deliveries',
        'GET /api/analytics/dashboard'
      ]
    }
  });
};
