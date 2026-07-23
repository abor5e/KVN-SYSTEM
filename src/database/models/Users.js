// ==========================================
//   Users Model
//   Per-guild user statistics and data
// ==========================================

const { Schema, model } = require('mongoose');

const UsersSchema = new Schema({
  guildId: { type: String, required: true },
  userId: { type: String, required: true },

  // ── Purchase Stats ────────────────────────
  totalOrders: { type: Number, default: 0 },
  totalSpent: { type: Number, default: 0 },
  completedOrders: { type: Number, default: 0 },

  // ── Last Active ───────────────────────────
  lastOrderAt: { type: Date, default: null },
}, { timestamps: true });

UsersSchema.index({ guildId: 1, userId: 1 }, { unique: true });

module.exports = model('Users', UsersSchema);
