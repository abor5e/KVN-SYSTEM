// ==========================================
//   Prices Model
//   Ad type pricing (editable via bot commands)
// ==========================================

const { Schema, model } = require('mongoose');

const PricesSchema = new Schema({
  guildId: { type: String, required: true },
  adType: { type: String, required: true },  // 'normal' | 'here' | 'everyone'
  price: { type: Number, required: true, min: 0 },
  updatedBy: { type: String, default: null }, // User ID who last updated
}, { timestamps: true });

// Compound index for fast lookups
PricesSchema.index({ guildId: 1, adType: 1 }, { unique: true });

module.exports = model('Prices', PricesSchema);
