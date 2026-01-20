import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { registerSchema, loginSchema } from '../validation/schemas';
import {
  hashPassword,
  comparePassword,
  generateToken,
  authenticate,
  AuthenticatedRequest
} from '../utils/auth-simple';

const router = express.Router();

// POST /api/auth/register - Register new user
router.post('/register', validate(registerSchema), asyncHandler(async (req, res) => {
  const { username, email, password, firstName, lastName, phone, role } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [
        { username },
        { email }
      ]
    }
  });

  if (existingUser) {
    throw createError('Username or email already exists', 409, 'USER_EXISTS');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user
  const user = await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      firstName,
      lastName,
      phone,
      role: role || 'AGENT'
    },
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      createdAt: true
    }
  });

  // Generate token
  const token = generateToken({
    id: user.id,
    username: user.username,
    role: user.role
  });

  logger.info(`New user registered: ${user.username} (${user.role})`);

  res.status(201).json({
    success: true,
    data: {
      user,
      token
    },
    message: 'User registered successfully'
  });
}));

// POST /api/auth/login - Login user
router.post('/login', validate(loginSchema), asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  // Find user
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { username },
        { email: username } // Allow login with email
      ]
    }
  });

  if (!user || !user.isActive) {
    throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Check password
  const isValidPassword = await comparePassword(password, user.password);
  
  if (!isValidPassword) {
    throw createError('Invalid credentials', 401, 'INVALID_CREDENTIALS');
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLogin: new Date() }
  });

  // Generate token
  const token = generateToken({
    id: user.id,
    username: user.username,
    role: user.role
  });

  logger.info(`User logged in: ${user.username} (${user.role})`);

  res.json({
    success: true,
    data: {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        lastLogin: user.lastLogin
      },
      token
    },
    message: 'Login successful'
  });
}));

// GET /api/auth/me - Get current user profile
router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      username: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      lastLogin: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          deliveries: true,
          createdBoxes: true
        }
      }
    }
  });

  if (!user) {
    throw createError('User not found', 404, 'USER_NOT_FOUND');
  }

  res.json({
    success: true,
    data: user
  });
}));

// POST /api/auth/refresh - Refresh token
router.post('/refresh', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const user = req.user!;

  // Generate new token
  const token = generateToken({
    id: user.id,
    username: user.username,
    role: user.role
  });

  res.json({
    success: true,
    data: {
      token
    },
    message: 'Token refreshed successfully'
  });
}));

// POST /api/auth/logout - Logout user (client-side token removal)
router.post('/logout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  logger.info(`User logged out: ${req.user!.username}`);

  res.json({
    success: true,
    message: 'Logged out successfully'
  });
}));

export default router;
