const socketSetup = (io, logger) => {
  io.on('connection', socket => {
    logger.info(`🔌 Socket connected: ${socket.id}`);
    socket.on('disconnect', () => {
      logger.info(`❌ Socket disconnected: ${socket.id}`);
    });
  });
};

module.exports = socketSetup;
