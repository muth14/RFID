import express from 'express';
import { prisma } from '../utils/database';
import { logger } from '../utils/logger';
import { asyncHandler } from '../middleware/errorHandler';
import { authenticate, authorize, AuthenticatedRequest } from '../utils/auth-simple';

const router = express.Router();

// GET /api/analytics/dashboard - Get dashboard statistics
router.get('/dashboard', authenticate, asyncHandler(async (req: AuthenticatedRequest, res) => {
  const today = new Date();
  const startOfDay = new Date(today.setHours(0, 0, 0, 0));
  const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

  // Basic counts
  const totalBoxes = await prisma.box.count({ where: { isActive: true } });
  const totalDeliveries = await prisma.delivery.count();
  const totalUsers = await prisma.user.count({ where: { isActive: true } });

  // Today's stats
  const deliveriesToday = await prisma.delivery.count({
    where: {
      createdAt: { gte: startOfDay }
    }
  });

  const deliveredToday = await prisma.delivery.count({
    where: {
      deliveredAt: { gte: startOfDay },
      status: 'DELIVERED'
    }
  });

  // Status breakdown
  const deliveryStatusCounts = await prisma.delivery.groupBy({
    by: ['status'],
    _count: { status: true }
  });

  const boxStatusCounts = await prisma.box.groupBy({
    by: ['status'],
    where: { isActive: true },
    _count: { status: true }
  });

  const boxConditionCounts = await prisma.box.groupBy({
    by: ['condition'],
    where: { isActive: true },
    _count: { condition: true }
  });

  // Most active agents
  const topAgents = await prisma.user.findMany({
    where: { role: 'AGENT', isActive: true },
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      _count: {
        select: { deliveries: true }
      }
    },
    orderBy: {
      deliveries: { _count: 'desc' }
    },
    take: 5
  });

  // Most used boxes
  const topBoxes = await prisma.box.findMany({
    where: { isActive: true },
    select: {
      boxId: true,
      description: true,
      usageCount: true,
      condition: true,
      status: true
    },
    orderBy: { usageCount: 'desc' },
    take: 10
  });

  // Recent activity
  const recentDeliveries = await prisma.delivery.findMany({
    include: {
      box: { select: { boxId: true } },
      agent: { select: { username: true, firstName: true, lastName: true } }
    },
    orderBy: { createdAt: 'desc' },
    take: 10
  });

  const stats = {
    overview: {
      totalBoxes,
      totalDeliveries,
      totalUsers,
      deliveriesToday,
      deliveredToday
    },
    statusBreakdown: {
      deliveries: deliveryStatusCounts.reduce((acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      }, {} as Record<string, number>),
      boxes: boxStatusCounts.reduce((acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      }, {} as Record<string, number>),
      boxConditions: boxConditionCounts.reduce((acc, item) => {
        acc[item.condition] = item._count.condition;
        return acc;
      }, {} as Record<string, number>)
    },
    topPerformers: {
      agents: topAgents,
      boxes: topBoxes
    },
    recentActivity: recentDeliveries
  };

  res.json({
    success: true,
    data: stats
  });
}));

export default router;
