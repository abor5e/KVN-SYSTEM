// ==========================================
//   Statistics Model
//   Guild-wide aggregate statistics
// ==========================================

const { Schema, model } = require('mongoose');

const StatisticsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  // ── Orders ────────────────────────────────
  totalOrders: { type: Number, default: 0 },
  completedOrders: { type: Number, default: 0 },
  failedOrders: { type: Number, default: 0 },
  totalRevenue: { type: Number, default: 0 },

  // ── Ads by Type ───────────────────────────
  adsByType: {
    normal: { type: Number, default: 0 },
    here: { type: Number, default: 0 },
    everyone: { type: Number, default: 0 },
  },

  // ── Coupons ───────────────────────────────
  couponsUsed: { type: Number, default: 0 },
  totalDiscountGiven: { type: Number, default: 0 },

  // ── Keywords ──────────────────────────────
  keywordsTriggered: { type: Number, default: 0 },
}, { timestamps: true });

/**
 * Increment a specific stat field.
 * @param {string} guildId
 * @param {object} increments - e.g. { totalOrders: 1, totalRevenue: 50 }
 */
StatisticsSchema.statics.increment = async function (guildId, increments) {
  return this.findOneAndUpdate(
    { guildId },
    { $inc: increments },
    { upsert: true, new: true }
  );
};

module.exports = model('Statistics', StatisticsSchema);
