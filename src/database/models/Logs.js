// ==========================================
//   Logs Model
//   System-wide action logging
// ==========================================

const { Schema, model } = require('mongoose');

const LogsSchema = new Schema({
  guildId: { type: String, required: true },
  type: {
    type: String,
    enum: [
      'order',        // Ad purchase orders
      'payment',      // Payment transfers
      'coupon',       // Coupon usage
      'settings',     // Settings changes
      'error',        // System errors
      'admin_cmd',    // Admin command usage
      'system',       // System toggle
      'keyword',      // Keyword triggered
    ],
    required: true,
  },
  action: { type: String, required: true },        // Short action description
  userId: { type: String, default: null },          // User who triggered it
  targetId: { type: String, default: null },        // Target user/object
  details: { type: Object, default: {} },           // Extra data (order ID, amount, etc.)
  severity: {
    type: String,
    enum: ['info', 'warn', 'error', 'success'],
    default: 'info',
  },
}, { timestamps: true });

LogsSchema.index({ guildId: 1, type: 1, createdAt: -1 });

module.exports = model('Logs', LogsSchema);
