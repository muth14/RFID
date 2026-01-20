import express from 'express';
import { prisma } from '../utils/database';
import { createError } from '../middleware/errorHandler';

const router = express.Router();

// GET /api/stats - Get dashboard statistics
router.get('/', async (req, res, next) => {
  try {
    // Get total scans
    const totalScans = await prisma.rFIDScan.count();

    // Get scans by status
    const scansByStatus = await prisma.rFIDScan.groupBy({
      by: ['status'],
      _count: {
        status: true
      }
    });

    // Convert to object for easier access
    const statusCounts = scansByStatus.reduce((acc, item) => {
      acc[item.status] = item._count.status;
      return acc;
    }, {} as Record<string, number>);

    // Get recent activity (last 24 hours)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const recentScans = await prisma.rFIDScan.count({
      where: {
        scanTime: {
          gte: yesterday
        }
      }
    });

    // Get top locations by scan count
    const topLocations = await prisma.location.findMany({
      include: {
        _count: {
          select: { scans: true }
        }
      },
      orderBy: {
        scans: {
          _count: 'desc'
        }
      },
      take: 5
    });

    // Get scan trends (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const dailyScans = await prisma.$queryRaw`
      SELECT 
        DATE(scanTime) as date,
        COUNT(*) as count,
        status
      FROM rfid_scans 
      WHERE scanTime >= ${weekAgo}
      GROUP BY DATE(scanTime), status
      ORDER BY date DESC
    ` as Array<{ date: string; count: number; status: string }>;

    // Get active boxes count
    const activeBoxes = await prisma.box.count({
      where: { isActive: true }
    });

    // Get boxes currently inside (last scan status = IN)
    const boxesInside = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'IN' AND b.isActive = true
    ` as Array<{ count: number }>;

    // Get boxes currently outside (last scan status = OUT)
    const boxesOutside = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'OUT' AND b.isActive = true
    ` as Array<{ count: number }>;

    // Get damaged boxes (last scan status = DAMAGED)
    const damagedBoxes = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'DAMAGED' AND b.isActive = true
    ` as Array<{ count: number }>;

    const stats = {
      overview: {
        totalScans,
        recentScans,
        activeBoxes,
        inside: boxesInside[0]?.count || 0,
        outside: boxesOutside[0]?.count || 0,
        damaged: damagedBoxes[0]?.count || 0
      },
      statusBreakdown: {
        IN: statusCounts.IN || 0,
        OUT: statusCounts.OUT || 0,
        DAMAGED: statusCounts.DAMAGED || 0
      },
      topLocations: topLocations.map(location => ({
        id: location.id,
        name: location.name,
        scanCount: location._count.scans
      })),
      trends: {
        daily: dailyScans
      }
    };

    res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/stats/summary - Get quick summary stats
router.get('/summary', async (req, res, next) => {
  try {
    const totalScans = await prisma.rFIDScan.count();
    
    const boxesInside = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'IN' AND b.isActive = true
    ` as Array<{ count: number }>;

    const boxesOutside = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'OUT' AND b.isActive = true
    ` as Array<{ count: number }>;

    const damagedBoxes = await prisma.$queryRaw`
      SELECT COUNT(DISTINCT b.id) as count
      FROM boxes b
      INNER JOIN (
        SELECT boxId, status, ROW_NUMBER() OVER (PARTITION BY boxId ORDER BY scanTime DESC) as rn
        FROM rfid_scans
      ) latest_scans ON b.id = latest_scans.boxId AND latest_scans.rn = 1
      WHERE latest_scans.status = 'DAMAGED' AND b.isActive = true
    ` as Array<{ count: number }>;

    res.json({
      success: true,
      data: {
        total: totalScans,
        inside: boxesInside[0]?.count || 0,
        outside: boxesOutside[0]?.count || 0,
        damaged: damagedBoxes[0]?.count || 0
      }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
