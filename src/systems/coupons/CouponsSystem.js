// ==========================================
//   Coupons System
//   Validates and applies discount coupons
// ==========================================

const Coupons = require('../../database/models/Coupons');
const logger = require('../../utils/logger');

class CouponsSystem {
  /**
   * Validate and fetch a coupon for a user.
   * Returns coupon data and whether it's valid.
   *
   * @param {string} guildId
   * @param {string} code
   * @param {string} userId
   * @returns {Promise<{ valid: boolean, coupon?: object, discount?: number, reason?: string }>}
   */
  static async validate(guildId, code, userId) {
    try {
      const coupon = await Coupons.findOne({
        guildId,
        code: code.toUpperCase().trim(),
      });

      if (!coupon) return { valid: false, reason: 'الكوبون غير موجود' };

      const validity = coupon.checkValidity(userId);
      if (!validity.valid) return { valid: false, reason: validity.reason };

      return { valid: true, coupon };
    } catch (err) {
      logger.error('CouponsSystem.validate error:', err.message);
      return { valid: false, reason: 'حدث خطأ أثناء التحقق من الكوبون' };
    }
  }

  /**
   * Calculate the discount amount for a base price using a coupon.
   *
   * @param {object} coupon - Mongoose coupon document
   * @param {number} basePrice
   * @returns {number} - Discount amount
   */
  static calculateDiscount(coupon, basePrice) {
    return coupon.calculateDiscount(basePrice);
  }

  /**
   * Mark a coupon as used by a user.
   *
   * @param {string} couponId - Mongoose _id
   * @param {string} userId
   */
  static async markUsed(couponId, userId) {
    await Coupons.findByIdAndUpdate(couponId, {
      $inc: { usedCount: 1 },
      $addToSet: { usedBy: userId },
    });
  }

  /**
   * Create a new coupon.
   */
  static async create({ guildId, code, discountType, discountValue, expiresAt, maxUses, oncePerMember, createdBy }) {
    return Coupons.create({
      guildId,
      code: code.toUpperCase().trim(),
      discountType,
      discountValue,
      expiresAt: expiresAt || null,
      maxUses: maxUses || null,
      oncePerMember: oncePerMember || false,
      createdBy,
    });
  }

  /**
   * Get all coupons for a guild.
   */
  static async getAll(guildId) {
    return Coupons.find({ guildId }).sort({ createdAt: -1 });
  }

  /**
   * Get a single coupon by code.
   */
  static async getByCode(guildId, code) {
    return Coupons.findOne({ guildId, code: code.toUpperCase().trim() });
  }

  /**
   * Toggle coupon active status.
   */
  static async toggle(guildId, code) {
    const coupon = await Coupons.findOne({ guildId, code: code.toUpperCase().trim() });
    if (!coupon) return null;
    coupon.isActive = !coupon.isActive;
    await coupon.save();
    return coupon;
  }

  /**
   * Delete a coupon.
   */
  static async delete(guildId, code) {
    return Coupons.findOneAndDelete({ guildId, code: code.toUpperCase().trim() });
  }

  /**
   * Format coupon info for display.
   */
  static format(coupon) {
    const discount = coupon.discountType === 'percentage'
      ? `${coupon.discountValue}%`
      : `${coupon.discountValue} C`;

    const expiry = coupon.expiresAt
      ? `<t:${Math.floor(coupon.expiresAt.getTime() / 1000)}:R>`
      : 'لا تنتهي';

    const maxUses = coupon.maxUses ? `${coupon.usedCount}/${coupon.maxUses}` : `${coupon.usedCount}/∞`;

    return [
      `**الكود:** \`${coupon.code}\``,
      `**الخصم:** ${discount}`,
      `**الحالة:** ${coupon.isActive ? '✅ مفعل' : '❌ معطل'}`,
      `**الانتهاء:** ${expiry}`,
      `**الاستخدامات:** ${maxUses}`,
      `**مرة واحدة لكل عضو:** ${coupon.oncePerMember ? 'نعم' : 'لا'}`,
    ].join('\n');
  }
}

module.exports = CouponsSystem;
