import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import { authenticate, optionalAuth, AuthenticatedRequest } from '../utils/auth-simple';
import { qrScanSchema } from '../validation/schemas';
import { qrCodeGenerator } from '../utils/qrCode';

const router = express.Router();

// POST /api/qr/scan - Scan QR code and get box info
router.post('/scan', optionalAuth, validate(qrScanSchema), asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { qrData, latitude, longitude } = req.body;

  // Parse QR code data
  const parsedData = qrCodeGenerator.parseQRData(qrData);
  
  if (!parsedData || !parsedData.boxId) {
    throw createError('Invalid QR code format', 400, 'INVALID_QR_CODE');
  }

  // Find the box
  const box = await prisma.box.findFirst({
    where: { 
      boxId: parsedData.boxId,
      isActive: true
    },
    include: {
      deliveries: {
        where: { status: { in: ['PENDING', 'IN_TRANSIT'] } },
        include: {
          agent: {
            select: { username: true, firstName: true, lastName: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: 1
      },
      _count: {
        select: { deliveries: true }
      }
    }
  });

  if (!box) {
    // Box doesn't exist - return info for creating new box
    return res.json({
      success: true,
      data: {
        boxExists: false,
        boxId: parsedData.boxId,
        canCreateBox: req.user && ['ADMIN', 'MANUFACTURER'].includes(req.user.role),
        message: 'Box not found in system. You can add it as a new box.'
      }
    });
  }

  // Log the scan event
  logger.info(`QR code scanned: ${box.boxId} by ${req.user?.username || 'anonymous'}`);

  res.json({
    success: true,
    data: {
      boxExists: true,
      box: {
        id: box.id,
        boxId: box.boxId,
        description: box.description,
        status: box.status,
        condition: box.condition,
        usageCount: box.usageCount,
        maxUsage: box.maxUsage,
        dimensions: box.dimensions,
        weight: box.weight,
        material: box.material,
        manufacturer: box.manufacturer,
        lastDelivery: box.lastDelivery,
        totalDeliveries: box._count.deliveries
      },
      currentDelivery: box.deliveries[0] || null,
      canDeliver: req.user && ['ADMIN', 'AGENT'].includes(req.user.role),
      canManage: req.user && ['ADMIN', 'MANUFACTURER'].includes(req.user.role)
    }
  });
}));

// GET /api/qr/generate/:boxId - Generate QR code for existing box
router.get('/generate/:boxId', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const { boxId } = req.params;

  const box = await prisma.box.findFirst({
    where: { boxId, isActive: true }
  });

  if (!box) {
    throw createError('Box not found', 404, 'BOX_NOT_FOUND');
  }

  // Generate new QR code
  const qrCodeBase64 = await qrCodeGenerator.generateBase64(box.qrCode);

  res.json({
    success: true,
    data: {
      boxId: box.boxId,
      qrCode: box.qrCode,
      qrCodeBase64,
      qrCodeImage: box.qrCodeImage
    }
  });
}));

// POST /api/qr/validate - Validate QR code format
router.post('/validate', validate(qrScanSchema), asyncHandler(async (req, res) => {
  const { qrData } = req.body;

  const isValid = qrCodeGenerator.validateQRData(qrData);
  const parsedData = qrCodeGenerator.parseQRData(qrData);

  res.json({
    success: true,
    data: {
      isValid,
      parsedData,
      message: isValid ? 'Valid QR code format' : 'Invalid QR code format'
    }
  });
}));

export default router;
