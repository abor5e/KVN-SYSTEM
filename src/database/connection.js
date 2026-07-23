// ==========================================
//   MongoDB Connection
//   Handles database connection lifecycle
// ==========================================

const mongoose = require('mongoose');
const logger = require('../utils/logger');
const config = require('../config/config');

/**
 * Connect to MongoDB.
 * Retries automatically on failure.
 */
async function connectDatabase() {
  try {
    await mongoose.connect(config.database.uri, config.database.options);
    logger.db('✅ Connected to MongoDB successfully');
  } catch (err) {
    logger.error('❌ MongoDB connection failed:', err.message);
    process.exit(1);
  }
}

// ── Connection Event Listeners ────────────
mongoose.connection.on('disconnected', () => {
  logger.warn('MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  logger.db('MongoDB reconnected successfully');
});

mongoose.connection.on('error', (err) => {
  logger.error('MongoDB error:', err.message);
});

module.exports = { connectDatabase };
