// ==========================================
//   Settings Model
//   Guild-level bot configuration
// ==========================================

const { Schema, model } = require('mongoose');

const SettingsSchema = new Schema({
  guildId: { type: String, required: true, unique: true },

  // ── Channel IDs ───────────────────────────
  channels: {
    ads: { type: String, default: null },        // Where ads are published
    payment: { type: String, default: null },     // ProBot transfer channel
    adPanel: { type: String, default: null },     // Ad purchase panel channel
    logs: { type: String, default: null },        // Admin logs channel
    adminNotify: { type: String, default: null }, // Admin notification channel
  },

  // ── Admin Roles ────────────────────────────
  adminRoles: [{ type: String }],

  // ── Store Account ID for ProBot transfers ──
  storeAccountId: { type: String, default: null },

  // ── Payment Instructions ───────────────────
  paymentInstructions: {
    type: String,
    default: 'قم بالتحويل عبر ProBot باستخدام الأمر:\n`C [معرف الحساب] [المبلغ]`',
  },
}, { timestamps: true });

module.exports = model('Settings', SettingsSchema);
