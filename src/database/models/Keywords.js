// ==========================================
//   Keywords Model
//   Custom keyword trigger system
// ==========================================

const { Schema, model } = require('mongoose');

const KeywordsSchema = new Schema({
  guildId: { type: String, required: true },
  trigger: { type: String, required: true },      // The keyword/phrase to match
  response: { type: String, default: null },       // Text response (optional)
  imageUrl: { type: String, default: null },       // Image URL to send (optional)
  isActive: { type: Boolean, default: true },
  createdBy: { type: String, required: true },
  usageCount: { type: Number, default: 0 },
}, { timestamps: true });

// One trigger per guild
KeywordsSchema.index({ guildId: 1, trigger: 1 }, { unique: true });

module.exports = model('Keywords', KeywordsSchema);
