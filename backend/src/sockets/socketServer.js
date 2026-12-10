const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

let ioInstance = null;

const initSocketServer = (httpServer) => {
  const allowedOrigins = process.env.CLIENT_URL.split(',').map((o) => o.trim());

  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
  });

  // Authenticate socket connection via JWT if provided; public viewers can still join event rooms
  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('_id role isActive');
        if (user && user.isActive) {
          socket.user = user;
        }
      }
      next();
    } catch {
      next();
    }
  });

  ioInstance.on('connection', (socket) => {
    if (socket.user) {
      socket.join(`user:${socket.user._id}`);
      if (socket.user.role === 'ORGANIZER') {
        socket.join(`organizer:${socket.user._id}`);
      }
      if (socket.user.role === 'ADMIN') {
        socket.join('role:ADMIN');
      }
    }

    socket.on('event:join', (eventId) => {
      if (eventId) socket.join(`event:${eventId}`);
    });

    socket.on('event:leave', (eventId) => {
      if (eventId) socket.leave(`event:${eventId}`);
    });
  });

  return ioInstance;
};

const getIO = () => ioInstance;

const emitToUser = (userId, event, payload) => {
  if (ioInstance && userId) {
    ioInstance.to(`user:${userId}`).emit(event, payload);
  }
};

const emitToOrganizer = (organizerId, event, payload) => {
  if (ioInstance && organizerId) {
    ioInstance.to(`organizer:${organizerId}`).emit(event, payload);
  }
};

const emitToAdmins = (event, payload) => {
  if (ioInstance) {
    ioInstance.to('role:ADMIN').emit(event, payload);
  }
};

const emitEventAvailability = (eventId, payload) => {
  if (ioInstance && eventId) {
    ioInstance.to(`event:${eventId}`).emit('ticket:availability', payload);
  }
};

module.exports = {
  initSocketServer,
  getIO,
  emitToUser,
  emitToOrganizer,
  emitToAdmins,
  emitEventAvailability,
};
