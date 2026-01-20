import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { authenticate, authorize, AuthenticatedRequest } from '../utils/auth-simple';
import { updateUserSchema, userFilterSchema } from '../validation/schemas';

const router = express.Router();

// GET /api/users - Get all users (Admin only)
router.get('/', authenticate, authorize(['ADMIN']), validate(userFilterSchema, 'query'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    role,
    isActive,
    search
  } = req.query as any;

  const skip = (page - 1) * limit;

  const where: any = {};
  
  if (role) where.role = role;
  if (typeof isActive === 'boolean') where.isActive = isActive;
  if (search) {
    where.OR = [
      { username: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } }
    ];
  }

  const total = await prisma.user.count({ where });

  const users = await prisma.user.findMany({
    where,
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      _count: {
        select: {
          deliveries: true,
          createdBoxes: true
        }
      }
    },
    orderBy: {
      [sortBy]: sortOrder
    },
    skip,
    take: limit
  });

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// PUT /api/users/:id - Update user (Admin only)
router.put('/:id', authenticate, authorize(['ADMIN']), validate(updateUserSchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const user = await prisma.user.findUnique({
    where: { id }
  });

  if (!user) {
    throw createError('User not found', 404, 'USER_NOT_FOUND');
  }

  const updatedUser = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      isActive: true,
      lastLogin: true,
      createdAt: true,
      updatedAt: true
    }
  });

  logger.info(`User updated: ${updatedUser.username} by ${req.user!.username}`);

  res.json({
    success: true,
    data: updatedUser,
    message: 'User updated successfully'
  });
}));

export default router;
