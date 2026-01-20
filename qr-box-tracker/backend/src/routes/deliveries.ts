import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { authenticate, authorize, AuthenticatedRequest } from '../utils/auth-simple';
import { createDeliverySchema, updateDeliverySchema, deliveryConfirmationSchema, deliveryFilterSchema } from '../validation/schemas';

const router = express.Router();

// GET /api/deliveries - Get all deliveries with filtering
router.get('/', authenticate, validate(deliveryFilterSchema, 'query'), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    status,
    agentId,
    boxId,
    startDate,
    endDate,
    search
  } = req.query as any;

  const skip = (page - 1) * limit;

  // Build where clause
  const where: any = {};
  
  if (status) where.status = status;
  if (agentId) where.agentId = agentId;
  if (boxId) where.boxId = boxId;
  
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }
  
  if (search) {
    where.OR = [
      { deliveryNumber: { contains: search, mode: 'insensitive' } },
      { deliveryAddress: { contains: search, mode: 'insensitive' } },
      { customerName: { contains: search, mode: 'insensitive' } }
    ];
  }

  // Role-based filtering
  if (req.user!.role === 'AGENT') {
    where.agentId = req.user!.id;
  }

  const total = await prisma.delivery.count({ where });

  const deliveries = await prisma.delivery.findMany({
    where,
    include: {
      box: {
        select: { boxId: true, description: true, condition: true }
      },
      agent: {
        select: { username: true, firstName: true, lastName: true }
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
      deliveries,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    }
  });
}));

// POST /api/deliveries - Create new delivery
router.post('/', authenticate, validate(createDeliverySchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const deliveryData = req.body;

  // Find the box
  const box = await prisma.box.findFirst({
    where: { 
      OR: [
        { id: deliveryData.boxId },
        { boxId: deliveryData.boxId }
      ]
    }
  });

  if (!box) {
    throw createError('Box not found', 404, 'BOX_NOT_FOUND');
  }

  const delivery = await prisma.delivery.create({
    data: {
      ...deliveryData,
      boxId: box.id,
      agentId: req.user!.id,
      trackingNumber: deliveryData.trackingNumber || `TRK${Date.now()}`
    },
    include: {
      box: {
        select: { boxId: true, description: true }
      },
      agent: {
        select: { username: true, firstName: true, lastName: true }
      }
    }
  });

  // Update box status
  await prisma.box.update({
    where: { id: box.id },
    data: { status: 'IN_TRANSIT' }
  });

  logger.info(`New delivery created: ${delivery.deliveryNumber} by ${req.user!.username}`);

  res.status(201).json({
    success: true,
    data: delivery,
    message: 'Delivery created successfully'
  });
}));

// POST /api/deliveries/:id/confirm - Confirm delivery
router.post('/:id/confirm', authenticate, validate(deliveryConfirmationSchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { id } = req.params;
  const confirmationData = req.body;

  const delivery = await prisma.delivery.findUnique({
    where: { id },
    include: { box: true }
  });

  if (!delivery) {
    throw createError('Delivery not found', 404, 'DELIVERY_NOT_FOUND');
  }

  // Check if user can confirm this delivery
  if (req.user!.role === 'AGENT' && delivery.agentId !== req.user!.id) {
    throw createError('You can only confirm your own deliveries', 403, 'UNAUTHORIZED_DELIVERY');
  }

  const updatedDelivery = await prisma.delivery.update({
    where: { id },
    data: {
      status: 'DELIVERED',
      deliveredAt: confirmationData.deliveredAt || new Date(),
      notes: confirmationData.notes,
      latitude: confirmationData.latitude,
      longitude: confirmationData.longitude,
      customerName: confirmationData.customerName || delivery.customerName
    },
    include: {
      box: {
        select: { boxId: true, description: true }
      },
      agent: {
        select: { username: true, firstName: true, lastName: true }
      }
    }
  });

  // Update box status and usage count
  await prisma.box.update({
    where: { id: delivery.boxId },
    data: {
      status: 'DELIVERED',
      usageCount: { increment: 1 },
      lastDelivery: new Date()
    }
  });

  logger.info(`Delivery confirmed: ${delivery.deliveryNumber} by ${req.user!.username}`);

  res.json({
    success: true,
    data: updatedDelivery,
    message: 'Delivery confirmed successfully'
  });
}));

export default router;
