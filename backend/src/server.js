require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { releaseExpiredReservations } = require('./services/seatService');
const { deleteExpiredEvents } = require('./services/eventCleanupService');
const { initSocketServer } = require('./sockets/socketServer');

const PORT = process.env.PORT;
if (!PORT) {
  throw new Error('PORT is not defined in environment variables');
}

const NODE_ENV = process.env.NODE_ENV;
if (!NODE_ENV) {
  throw new Error('NODE_ENV is not defined in environment variables');
}

const scheduleDailyMidnightCleanup = () => {
  const now = new Date();
  const nextMidnight = new Date(now);
  nextMidnight.setHours(24, 0, 0, 0); // Next 12:00 AM
  const msUntilMidnight = nextMidnight.getTime() - now.getTime();

  setTimeout(() => {
    deleteExpiredEvents()
      .catch((err) => console.error('Expired event cleanup error:', err.message))
      .finally(() => scheduleDailyMidnightCleanup());
  }, msUntilMidnight);
};

const startServer = async () => {
  try {
    await connectDB();

    // Clean up any already-expired events on startup, then daily at 12:00 AM
    deleteExpiredEvents().catch((err) => console.error('Expired event cleanup error:', err.message));
    scheduleDailyMidnightCleanup();

    const server = http.createServer(app);
    initSocketServer(server);

    setInterval(() => {
      releaseExpiredReservations().catch((err) => console.error('Reservation cleanup error:', err.message));
    }, 60 * 1000);

    server.listen(PORT, () => {
      console.log(`EVENTORA server running in ${NODE_ENV} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
