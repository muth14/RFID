import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { createScanSchema, updateScanSchema, scanFilterSchema } from '../validation/schemas';
import { broadcastNewScan } from '../services/websocketService';

const router = express.Router();

// GET /api/scans - Get all scans with filtering and pagination
router.get('/', validate(scanFilterSchema, 'query'), async (req, res, next) => {
  try {
    const {
      page,
      limit,
      sortBy = 'scanTime',
      sortOrder,
      status,
      boxId,
      locationId,
      startDate,
      endDate
    } = req.query as any;

    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {};
    
    if (status) where.status = status;
    if (locationId) where.locationId = locationId;
    if (startDate || endDate) {
      where.scanTime = {};
      if (startDate) where.scanTime.gte = new Date(startDate);
      if (endDate) where.scanTime.lte = new Date(endDate);
    }
    if (boxId) {
      where.box = {
        boxId: {
          contains: boxId,
          mode: 'insensitive'
        }
      };
    }

    // Get total count for pagination
    const total = await prisma.rFIDScan.count({ where });

    // Get scans with relations
    const scans = await prisma.rFIDScan.findMany({
      where,
      include: {
        box: true,
        location: true
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip,
      take: limit
    });

    // Transform data to match frontend interface
    const transformedScans = scans.map(scan => ({
      id: scan.id,
      boxId: scan.box.boxId,
      scanTime: scan.scanTime,
      status: scan.status,
      location: scan.location?.name,
      notes: scan.notes
    }));

    res.json({
      success: true,
      data: {
        scans: transformedScans,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/scans/:id - Get single scan
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const scan = await prisma.rFIDScan.findUnique({
      where: { id },
      include: {
        box: true,
        location: true
      }
    });

    if (!scan) {
      return next(createError('Scan not found', 404));
    }

    const transformedScan = {
      id: scan.id,
      boxId: scan.box.boxId,
      scanTime: scan.scanTime,
      status: scan.status,
      location: scan.location?.name,
      notes: scan.notes
    };

    res.json({
      success: true,
      data: transformedScan
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/scans - Create new scan
router.post('/', validate(createScanSchema), async (req, res, next) => {
  try {
    const { boxId, status, locationId, notes, scanTime } = req.body;

    // Find or create box
    let box = await prisma.box.findFirst({
      where: { boxId }
    });

    if (!box) {
      box = await prisma.box.create({
        data: { boxId }
      });
    }

    // Validate location if provided
    if (locationId) {
      const location = await prisma.location.findUnique({
        where: { id: locationId }
      });
      if (!location) {
        return next(createError('Location not found', 404));
      }
    }

    // Create scan
    const scan = await prisma.rFIDScan.create({
      data: {
        boxId: box.id,
        status,
        locationId,
        notes,
        scanTime: scanTime ? new Date(scanTime) : new Date()
      },
      include: {
        box: true,
        location: true
      }
    });

    const transformedScan = {
      id: scan.id,
      boxId: scan.box.boxId,
      scanTime: scan.scanTime,
      status: scan.status,
      location: scan.location?.name,
      notes: scan.notes
    };

    // Emit real-time update via WebSocket
    broadcastNewScan(transformedScan);

    logger.info(`New RFID scan created: ${scan.id} for box ${scan.box.boxId}`);

    res.status(201).json({
      success: true,
      data: transformedScan
    });
  } catch (error) {
    next(error);
  }
});

export default router;
