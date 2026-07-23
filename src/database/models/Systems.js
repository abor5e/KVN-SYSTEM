// ==========================================
//   Systems Model
//   Enable/disable individual bot systems
// ==========================================

const { Schema, model } = require('mongoose');

// List of all toggleable systems in the bot
const SYSTEM_NAMES = ['ads', 'payments', 'coupons', 'keywords', 'say'];

const SystemsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  // Each system has an enabled flag
  ads:      { type: Boolean, default: true },
  payments: { type: Boolean, default: true },
  coupons:  { type: Boolean, default: true },
  keywords: { type: Boolean, default: true },
  say:      { type: Boolean, default: true },
}, { timestamps: true });

/**
 * Get or create the systems document for a guild.
 * @param {string} guildId
 */
SystemsSchema.statics.getOrCreate = async function (guildId) {
  let doc = await this.findOne({ guildId });
  if (!doc) {
    doc = await this.create({ guildId });
  }
  return doc;
};

/**
 * Check if a system is enabled for a guild.
 * @param {string} guildId
 * @param {string} systemName
 * @returns {Promise<boolean>}
 */
SystemsSchema.statics.isEnabled = async function (guildId, systemName) {
  const doc = await this.getOrCreate(guildId);
  return doc[systemName] ?? true;
};

module.exports = { model: model('Systems', SystemsSchema), SYSTEM_NAMES };
