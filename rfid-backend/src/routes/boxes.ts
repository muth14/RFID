import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { createBoxSchema, updateBoxSchema, paginationSchema } from '../validation/schemas';

const router = express.Router();

// GET /api/boxes - Get all boxes
router.get('/', validate(paginationSchema, 'query'), async (req, res, next) => {
  try {
    const { page, limit, sortBy = 'createdAt', sortOrder } = req.query as any;
    const skip = (page - 1) * limit;

    const total = await prisma.box.count({
      where: { isActive: true }
    });

    const boxes = await prisma.box.findMany({
      where: { isActive: true },
      include: {
        scans: {
          orderBy: { scanTime: 'desc' },
          take: 1,
          include: {
            location: true
          }
        },
        _count: {
          select: { scans: true }
        }
      },
      orderBy: {
        [sortBy]: sortOrder
      },
      skip,
      take: limit
    });

    const transformedBoxes = boxes.map(box => ({
      id: box.id,
      boxId: box.boxId,
      description: box.description,
      isActive: box.isActive,
      createdAt: box.createdAt,
      updatedAt: box.updatedAt,
      lastScan: box.scans[0] ? {
        scanTime: box.scans[0].scanTime,
        status: box.scans[0].status,
        location: box.scans[0].location?.name
      } : null,
      totalScans: box._count.scans
    }));

    res.json({
      success: true,
      data: {
        boxes: transformedBoxes,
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

// GET /api/boxes/:id - Get single box
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const box = await prisma.box.findUnique({
      where: { id },
      include: {
        scans: {
          orderBy: { scanTime: 'desc' },
          include: {
            location: true
          }
        }
      }
    });

    if (!box) {
      return next(createError('Box not found', 404));
    }

    const transformedBox = {
      id: box.id,
      boxId: box.boxId,
      description: box.description,
      isActive: box.isActive,
      createdAt: box.createdAt,
      updatedAt: box.updatedAt,
      scans: box.scans.map(scan => ({
        id: scan.id,
        scanTime: scan.scanTime,
        status: scan.status,
        location: scan.location?.name,
        notes: scan.notes
      }))
    };

    res.json({
      success: true,
      data: transformedBox
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/boxes - Create new box
router.post('/', validate(createBoxSchema), async (req, res, next) => {
  try {
    const { boxId, description } = req.body;

    // Check if box already exists
    const existingBox = await prisma.box.findFirst({
      where: { boxId }
    });

    if (existingBox) {
      return next(createError('Box with this ID already exists', 409));
    }

    const box = await prisma.box.create({
      data: {
        boxId,
        description
      }
    });

    logger.info(`New box created: ${box.boxId}`);

    res.status(201).json({
      success: true,
      data: box
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/boxes/:id - Update box
router.put('/:id', validate(updateBoxSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const box = await prisma.box.findUnique({
      where: { id }
    });

    if (!box) {
      return next(createError('Box not found', 404));
    }

    // Check if new boxId already exists (if being updated)
    if (updateData.boxId && updateData.boxId !== box.boxId) {
      const existingBox = await prisma.box.findFirst({
        where: { boxId: updateData.boxId }
      });

      if (existingBox) {
        return next(createError('Box with this ID already exists', 409));
      }
    }

    const updatedBox = await prisma.box.update({
      where: { id },
      data: updateData
    });

    logger.info(`Box updated: ${updatedBox.boxId}`);

    res.json({
      success: true,
      data: updatedBox
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/boxes/:id - Soft delete box
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const box = await prisma.box.findUnique({
      where: { id }
    });

    if (!box) {
      return next(createError('Box not found', 404));
    }

    await prisma.box.update({
      where: { id },
      data: { isActive: false }
    });

    logger.info(`Box soft deleted: ${box.boxId}`);

    res.json({
      success: true,
      message: 'Box deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
