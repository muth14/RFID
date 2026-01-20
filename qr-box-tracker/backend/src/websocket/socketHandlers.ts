import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../utils/logger';
import { prisma } from '../utils/database';
import { verifyToken } from '../utils/auth-simple';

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

    // Join user to appropriate rooms
    if (socket.user) {
      socket.join(`user_${socket.user.id}`);
      socket.join(`role_${socket.user.role}`);
    }
    socket.join('general');

    // Handle delivery status updates
    socket.on('deliveryUpdate', async (data) => {
      try {
        logger.info(`Delivery update from ${socket.id}:`, data);
        
        // Broadcast to all connected clients
        io.to('general').emit('deliveryStatusChanged', {
          deliveryId: data.deliveryId,
          status: data.status,
          timestamp: new Date().toISOString(),
          updatedBy: socket.user?.username || 'Anonymous'
        });
      } catch (error) {
        logger.error('Error handling delivery update:', error);
        socket.emit('error', { message: 'Failed to process delivery update' });
      }
    });

    // Handle box status updates
    socket.on('boxUpdate', async (data) => {
      try {
        logger.info(`Box update from ${socket.id}:`, data);
        
        // Broadcast to manufacturer and admin roles
        io.to('role_MANUFACTURER').to('role_ADMIN').emit('boxStatusChanged', {
          boxId: data.boxId,
          status: data.status,
          condition: data.condition,
          timestamp: new Date().toISOString(),
          updatedBy: socket.user?.username || 'Anonymous'
        });
      } catch (error) {
        logger.error('Error handling box update:', error);
        socket.emit('error', { message: 'Failed to process box update' });
      }
    });

    // Handle QR scan events
    socket.on('qrScanned', async (data) => {
      try {
        logger.info(`QR scan from ${socket.id}:`, data);
        
        // Broadcast scan event to admins
        io.to('role_ADMIN').emit('qrScanEvent', {
          boxId: data.boxId,
          scannedBy: socket.user?.username || 'Anonymous',
          location: data.location,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        logger.error('Error handling QR scan:', error);
        socket.emit('error', { message: 'Failed to process QR scan' });
      }
    });

    // Handle real-time stats requests
    socket.on('requestStats', async () => {
      try {
        const stats = await getLatestStats();
        socket.emit('statsUpdate', stats);
      } catch (error) {
        logger.error('Error fetching stats for socket:', error);
        socket.emit('error', { message: 'Failed to fetch stats' });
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
    const totalBoxes = await prisma.box.count({ where: { isActive: true } });
    const totalDeliveries = await prisma.delivery.count();
    const deliveredToday = await prisma.delivery.count({
      where: {
        deliveredAt: {
          gte: new Date(new Date().setHours(0, 0, 0, 0))
        },
        status: 'DELIVERED'
      }
    });
    const inTransit = await prisma.delivery.count({
      where: { status: 'IN_TRANSIT' }
    });

    return {
      totalBoxes,
      totalDeliveries,
      deliveredToday,
      inTransit,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Error getting latest stats:', error);
    throw error;
  }
};

// Function to broadcast delivery update
export const broadcastDeliveryUpdate = (io: SocketIOServer, deliveryData: any) => {
  io.to('general').emit('deliveryUpdate', deliveryData);
  logger.info(`Broadcasted delivery update: ${deliveryData.id}`);
};

// Function to broadcast box update
export const broadcastBoxUpdate = (io: SocketIOServer, boxData: any) => {
  io.to('role_MANUFACTURER').to('role_ADMIN').emit('boxUpdate', boxData);
  logger.info(`Broadcasted box update: ${boxData.boxId}`);
};
