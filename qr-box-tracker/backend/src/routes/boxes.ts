import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { authenticate, authorize, AuthenticatedRequest } from '../utils/auth-simple';
import { createBoxSchema, updateBoxSchema, boxFilterSchema } from '../validation/schemas';
import { qrCodeGenerator } from '../utils/qrCode';

const router = express.Router();

// GET /api/boxes - Get all boxes with filtering and pagination
router.get('/', validate(boxFilterSchema, 'query'), asyncHandler(async (req, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    status,
    condition,
    manufacturer,
    search
  } = req.query as any;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = { isActive: true };
  
  if (status) where.status = status;
  if (condition) where.condition = condition;
  if (manufacturer) where.manufacturer = { contains: manufacturer, mode: 'insensitive' };
  if (search) {
    where.OR = [
      { boxId: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } }
    ];
  }

  // Get total count for pagination
  const total = await prisma.box.count({ where });

  // Get boxes with relations
  const boxes = await prisma.box.findMany({
    where,
    include: {
      creator: {
        select: { username: true, firstName: true, lastName: true }
      },
      _count: {
        select: { deliveries: true }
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
      boxes,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// GET /api/boxes/:id - Get single box
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const box = await prisma.box.findUnique({
    where: { id },
    include: {
      creator: {
        select: { username: true, firstName: true, lastName: true }
      },
      deliveries: {
        orderBy: { createdAt: 'desc' },
        include: {
          agent: {
            select: { username: true, firstName: true, lastName: true }
          }
        }
      }
    }
  });

  if (!box) {
    throw createError('Box not found', 404, 'BOX_NOT_FOUND');
  }

  res.json({
    success: true,
    data: box
  });
}));

// POST /api/boxes - Create new box
router.post('/', authenticate, authorize(['ADMIN', 'MANUFACTURER']), validate(createBoxSchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const boxData = req.body;

  // Check if box already exists
  const existingBox = await prisma.box.findFirst({
    where: { boxId: boxData.boxId }
  });

  if (existingBox) {
    throw createError('Box with this ID already exists', 409, 'BOX_EXISTS');
  }

  // Generate QR code
  const { qrCode, qrCodeImage } = await qrCodeGenerator.generateBoxQR(boxData.boxId);

  const box = await prisma.box.create({
    data: {
      ...boxData,
      qrCode,
      qrCodeImage,
      createdBy: req.user!.id
    },
    include: {
      creator: {
        select: { username: true, firstName: true, lastName: true }
      }
    }
  });

  logger.info(`New box created: ${box.boxId} by ${req.user!.username}`);

  res.status(201).json({
    success: true,
    data: box,
    message: 'Box created successfully'
  });
}));

// PUT /api/boxes/:id - Update box
router.put('/:id', authenticate, authorize(['ADMIN', 'MANUFACTURER']), validate(updateBoxSchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const box = await prisma.box.findUnique({
    where: { id }
  });

  if (!box) {
    throw createError('Box not found', 404, 'BOX_NOT_FOUND');
  }

  // Check if new boxId already exists (if being updated)
  if (updateData.boxId && updateData.boxId !== box.boxId) {
    const existingBox = await prisma.box.findFirst({
      where: { boxId: updateData.boxId }
    });

    if (existingBox) {
      throw createError('Box with this ID already exists', 409, 'BOX_EXISTS');
    }

    // Generate new QR code if boxId is changing
    const { qrCode, qrCodeImage } = await qrCodeGenerator.generateBoxQR(updateData.boxId);
    updateData.qrCode = qrCode;
    updateData.qrCodeImage = qrCodeImage;
  }

  const updatedBox = await prisma.box.update({
    where: { id },
    data: updateData,
    include: {
      creator: {
        select: { username: true, firstName: true, lastName: true }
      }
    }
  });

  logger.info(`Box updated: ${updatedBox.boxId} by ${req.user!.username}`);

  res.json({
    success: true,
    data: updatedBox,
    message: 'Box updated successfully'
  });
}));

// DELETE /api/boxes/:id - Soft delete box
router.delete('/:id', authenticate, authorize(['ADMIN']), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;

  const box = await prisma.box.findUnique({
    where: { id }
  });

  if (!box) {
    throw createError('Box not found', 404, 'BOX_NOT_FOUND');
  }

  await prisma.box.update({
    where: { id },
    data: { isActive: false }
  });

  logger.info(`Box soft deleted: ${box.boxId} by ${req.user!.username}`);

  res.json({
    success: true,
    message: 'Box deleted successfully'
  });
}));

export default router;
