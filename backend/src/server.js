require('dotenv').config();
const http = require('http');
const app = require('./app');
const connectDB = require('./config/db');
const { releaseExpiredReservations } = require('./services/seatService');
const { initSocketServer } = require('./sockets/socketServer');

const PORT = process.env.PORT;
if (!PORT) {
  throw new Error('PORT is not defined in environment variables');
}

const NODE_ENV = process.env.NODE_ENV;
if (!NODE_ENV) {
  throw new Error('NODE_ENV is not defined in environment variables');
}

const startServer = async () => {
  try {
    await connectDB();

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
