// ==========================================
//   Orders Model
//   Ad purchase orders tracking
// ==========================================

const { Schema, model } = require('mongoose');

const OrdersSchema = new Schema({
  orderId: { type: String, required: true, unique: true },  // e.g. ORD-XXXX
  guildId: { type: String, required: true },
  userId: { type: String, required: true },

  // ── Ad Details ────────────────────────────
  adType: { type: String, required: true },       // 'normal' | 'here' | 'everyone'
  adContent: { type: String, default: null },     // Written ad text

  // ── Pricing ───────────────────────────────
  originalPrice: { type: Number, required: true },
  discount: { type: Number, default: 0 },
  finalPrice: { type: Number, required: true },
  couponCode: { type: String, default: null },

  // ── Payment Tracking ─────────────────────
  amountPaid: { type: Number, default: 0 },       // How much has been received
  processedMessageIds: [{ type: String }],         // ProBot message IDs already counted

  // ── Status ────────────────────────────────
  status: {
    type: String,
    enum: [
      'pending_payment',   // Waiting for payment
      'partial_payment',   // Partial payment received
      'payment_received',  // Full payment received, waiting for ad
      'pending_ad',        // Waiting for user to write ad
      'completed',         // Ad published
      'failed',            // Payment failed
      'expired',           // Order expired
      'cancelled',         // Order cancelled
    ],
    default: 'pending_payment',
  },

  // ── Discord References ────────────────────
  panelMessageId: { type: String, default: null },     // Panel message in channel
  ephemeralData: { type: Object, default: {} },         // Stored ephemeral state

  // ── Timestamps ────────────────────────────
  expiresAt: { type: Date, required: true },
}, { timestamps: true });

OrdersSchema.index({ guildId: 1, userId: 1, status: 1 });

module.exports = model('Orders', OrdersSchema);
