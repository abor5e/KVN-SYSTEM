// ==========================================
//   Coupons Model
//   Discount coupon system
// ==========================================

const { Schema, model } = require('mongoose');

const CouponsSchema = new Schema({
  guildId: { type: String, required: true },
  code: { type: String, required: true },         // Coupon code (case-insensitive)

  // ── Discount Settings ─────────────────────
  discountType: {
    type: String,
    enum: ['percentage', 'fixed'],
    required: true,
  },
  discountValue: { type: Number, required: true, min: 0 }, // % or fixed amount

  // ── Validity Settings ─────────────────────
  isActive: { type: Boolean, default: true },
  expiresAt: { type: Date, default: null },        // null = never expires

  // ── Usage Limits ──────────────────────────
  maxUses: { type: Number, default: null },         // null = unlimited
  usedCount: { type: Number, default: 0 },
  oncePerMember: { type: Boolean, default: false }, // One use per user

  // ── Track who used it ─────────────────────
  usedBy: [{ type: String }],                      // Array of user IDs

  createdBy: { type: String, required: true },     // Admin user ID
}, { timestamps: true });

// Compound unique index: one coupon code per guild
CouponsSchema.index({ guildId: 1, code: 1 }, { unique: true });

/**
 * Calculate the discount amount for a given base price.
 * @param {number} basePrice
 * @returns {number} discount amount
 */
CouponsSchema.methods.calculateDiscount = function (basePrice) {
  if (this.discountType === 'percentage') {
    return Math.floor(basePrice * (this.discountValue / 100));
  }
  return Math.min(this.discountValue, basePrice); // Can't discount more than price
};

/**
 * Check if coupon is valid for a specific user.
 * @param {string} userId
 * @returns {{ valid: boolean, reason?: string }}
 */
CouponsSchema.methods.checkValidity = function (userId) {
  if (!this.isActive) return { valid: false, reason: 'الكوبون غير مفعل حالياً' };
  if (this.expiresAt && new Date() > this.expiresAt)
    return { valid: false, reason: 'انتهت صلاحية الكوبون' };
  if (this.maxUses !== null && this.usedCount >= this.maxUses)
    return { valid: false, reason: 'تم استنفاد الحد الأقصى لاستخدامات الكوبون' };
  if (this.oncePerMember && this.usedBy.includes(userId))
    return { valid: false, reason: 'لقد استخدمت هذا الكوبون من قبل' };
  return { valid: true };
};

module.exports = model('Coupons', CouponsSchema);
