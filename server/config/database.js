// db.js
const mongoose = require('mongoose');
const logger = require('./logger'); // Assume you have a logger utility
const env = require('./validateEnv');    // Assume you store env vars in a config file

// Optional: Handle unexpected mongoose events
const setupMongooseEventHandlers = () => {
  mongoose.connection.on('connected', () => {
    logger.info('✅ Mongoose connected to DB');
  });

  mongoose.connection.on('error', (err) => {
    logger.error('❌ Mongoose connection error:', err);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('⚠️  Mongoose disconnected');
  });

  process.on('SIGINT', async () => {
    await mongoose.connection.close();
    logger.info('🛑 Mongoose connection closed due to app termination');
    process.exit(0);
  });
};

const connectDB = async () => {
  try {
    await mongoose.connect(env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      // Optional settings
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      dbName: env.DB_NAME, // If your URI doesn't include DB name
    });

    setupMongooseEventHandlers();
    logger.info('✅ MongoDB connected successfully');
  } catch (err) {
    logger.error('❌ Initial MongoDB connection error:', err);
    process.exit(1); // Exit if cannot connect initially
  }
};

module.exports = connectDB;
