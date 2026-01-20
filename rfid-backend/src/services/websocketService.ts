import { Server as SocketIOServer } from 'socket.io';

let ioInstance: SocketIOServer | null = null;

export const setSocketIOInstance = (io: SocketIOServer) => {
  ioInstance = io;
};

export const getSocketIOInstance = (): SocketIOServer | null => {
  return ioInstance;
};

export const broadcastNewScan = (scanData: any) => {
  if (ioInstance) {
    ioInstance.to('general').emit('newScan', scanData);
  }
};

export const broadcastStatsUpdate = (stats: any) => {
  if (ioInstance) {
    ioInstance.to('general').emit('statsUpdate', stats);
  }
};
