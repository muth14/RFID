import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import { prisma } from '../utils/database';
import { verifyToken } from '../utils/auth';

export interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    username: string;
    role: string;
  };
}

export const setupSocketHandlers = (io: SocketIOServer) => {
  // Authentication middleware for WebSocket
  io.use(async (socket: AuthenticatedSocket, next) => {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
      
      if (!token) {
        // Allow anonymous connections for now
        logger.info(`Anonymous socket connection: ${socket.id}`);
        return next();
      }

      const decoded = verifyToken(token);
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: {
          id: true,
          username: true,
          role: true,
          isActive: true
        }
      });

      if (!user || !user.isActive) {
        return next(new Error('Authentication failed'));
      }

      socket.user = user;
      logger.info(`Authenticated socket connection: ${socket.id} (${user.username})`);
      next();
    } catch (error) {
      logger.error('Socket authentication error:', error);
      next(new Error('Authentication failed'));
    }
  });

  io.on('connection', (socket: AuthenticatedSocket) => {
    logger.info(`Client connected: ${socket.id}${socket.user ? ` (${socket.user.username})` : ' (anonymous)'}`);

    // Join user to a room based on their role or general room
    if (socket.user) {
      socket.join(`user_${socket.user.id}`);
      socket.join(`role_${socket.user.role}`);
    }
    socket.join('general');

    // Handle client requesting latest stats
    socket.on('requestStats', async () => {
      try {
        const stats = await getLatestStats();
        socket.emit('statsUpdate', stats);
      } catch (error) {
        logger.error('Error fetching stats for socket:', error);
        socket.emit('error', { message: 'Failed to fetch stats' });
      }
    });

    // Handle client requesting recent scans
    socket.on('requestRecentScans', async (limit = 10) => {
      try {
        const scans = await prisma.rFIDScan.findMany({
          take: limit,
          orderBy: { scanTime: 'desc' },
          include: {
            box: true,
            location: true
          }
        });

        const transformedScans = scans.map(scan => ({
          id: scan.id,
          boxId: scan.box.boxId,
          scanTime: scan.scanTime,
          status: scan.status,
          location: scan.location?.name,
          notes: scan.notes
        }));

        socket.emit('recentScansUpdate', transformedScans);
      } catch (error) {
        logger.error('Error fetching recent scans for socket:', error);
        socket.emit('error', { message: 'Failed to fetch recent scans' });
      }
    });

    // Handle ping/pong for connection health
    socket.on('ping', () => {
      socket.emit('pong');
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Client disconnected: ${socket.id} (${reason})${socket.user ? ` (${socket.user.username})` : ''}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.id}:`, error);
    });
  });

  return io;
};

// Helper function to get latest stats
const getLatestStats = async () => {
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

    return {
      total: totalScans,
      inside: boxesInside[0]?.count || 0,
      outside: boxesOutside[0]?.count || 0,
      damaged: damagedBoxes[0]?.count || 0,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Error getting latest stats:', error);
    throw error;
  }
};

// Function to broadcast new scan to all connected clients
export const broadcastNewScan = (io: SocketIOServer, scanData: any) => {
  io.to('general').emit('newScan', scanData);
  logger.info(`Broadcasted new scan: ${scanData.boxId}`);
};

// Function to broadcast stats update
export const broadcastStatsUpdate = async (io: SocketIOServer) => {
  try {
    const stats = await getLatestStats();
    io.to('general').emit('statsUpdate', stats);
    logger.info('Broadcasted stats update');
  } catch (error) {
    logger.error('Error broadcasting stats update:', error);
  }
};
