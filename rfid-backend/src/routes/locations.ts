import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { validate } from '../middleware/validation';
import { createError } from '../middleware/errorHandler';
import { createLocationSchema, updateLocationSchema, paginationSchema } from '../validation/schemas';

const router = express.Router();

// GET /api/locations - Get all locations
router.get('/', validate(paginationSchema, 'query'), async (req, res, next) => {
  try {
    const { page, limit, sortBy = 'name', sortOrder } = req.query as any;
    const skip = (page - 1) * limit;

    const total = await prisma.location.count({
      where: { isActive: true }
    });

    const locations = await prisma.location.findMany({
      where: { isActive: true },
      include: {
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

    const transformedLocations = locations.map(location => ({
      id: location.id,
      name: location.name,
      description: location.description,
      isActive: location.isActive,
      createdAt: location.createdAt,
      updatedAt: location.updatedAt,
      totalScans: location._count.scans
    }));

    res.json({
      success: true,
      data: {
        locations: transformedLocations,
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

// GET /api/locations/:id - Get single location
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const location = await prisma.location.findUnique({
      where: { id },
      include: {
        scans: {
          orderBy: { scanTime: 'desc' },
          take: 10,
          include: {
            box: true
          }
        }
      }
    });

    if (!location) {
      return next(createError('Location not found', 404));
    }

    const transformedLocation = {
      id: location.id,
      name: location.name,
      description: location.description,
      isActive: location.isActive,
      createdAt: location.createdAt,
      updatedAt: location.updatedAt,
      recentScans: location.scans.map(scan => ({
        id: scan.id,
        boxId: scan.box.boxId,
        scanTime: scan.scanTime,
        status: scan.status,
        notes: scan.notes
      }))
    };

    res.json({
      success: true,
      data: transformedLocation
    });
  } catch (error) {
    next(error);
  }
});

// POST /api/locations - Create new location
router.post('/', validate(createLocationSchema), async (req, res, next) => {
  try {
    const { name, description } = req.body;

    // Check if location already exists
    const existingLocation = await prisma.location.findFirst({
      where: { name }
    });

    if (existingLocation) {
      return next(createError('Location with this name already exists', 409));
    }

    const location = await prisma.location.create({
      data: {
        name,
        description
      }
    });

    logger.info(`New location created: ${location.name}`);

    res.status(201).json({
      success: true,
      data: location
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/locations/:id - Update location
router.put('/:id', validate(updateLocationSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const location = await prisma.location.findUnique({
      where: { id }
    });

    if (!location) {
      return next(createError('Location not found', 404));
    }

    // Check if new name already exists (if being updated)
    if (updateData.name && updateData.name !== location.name) {
      const existingLocation = await prisma.location.findFirst({
        where: { name: updateData.name }
      });

      if (existingLocation) {
        return next(createError('Location with this name already exists', 409));
      }
    }

    const updatedLocation = await prisma.location.update({
      where: { id },
      data: updateData
    });

    logger.info(`Location updated: ${updatedLocation.name}`);

    res.json({
      success: true,
      data: updatedLocation
    });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/locations/:id - Soft delete location
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    const location = await prisma.location.findUnique({
      where: { id }
    });

    if (!location) {
      return next(createError('Location not found', 404));
    }

    await prisma.location.update({
      where: { id },
      data: { isActive: false }
    });

    logger.info(`Location soft deleted: ${location.name}`);

    res.json({
      success: true,
      message: 'Location deleted successfully'
    });
  } catch (error) {
    next(error);
  }
});

export default router;
