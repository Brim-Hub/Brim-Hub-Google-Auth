const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const connectDB = require('./config/database');
const env = require('./config/validateEnv');
const logger = require('./config/logger');
const socketSetup = require('./sockets/socket');

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: env.CLIENT_URL,
    credentials: true,
  },
});

socketSetup(io, logger);

connectDB(env.MONGO_URI);

server.listen(env.PORT, () => {
  logger.info(`🚀 Server running on http://localhost:${env.PORT}`);
});

// Graceful shutdown
const shutdown = async () => {
  logger.info('🛑 Shutting down...');
  await server.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
