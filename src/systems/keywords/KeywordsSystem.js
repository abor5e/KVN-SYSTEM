// ==========================================
//   Keywords System
//   Custom trigger words → auto-response
// ==========================================

const Keywords = require('../../database/models/Keywords');
const Statistics = require('../../database/models/Statistics');
const logger = require('../../utils/logger');

class KeywordsSystem {
  /**
   * Handle incoming message and check for keyword triggers.
   *
   * @param {Message} message - Discord.js Message object
   * @param {LogsSystem} logsSystem
   * @returns {Promise<boolean>} - Whether a keyword was triggered
   */
  static async handle(message, logsSystem) {
    try {
      const content = message.content.trim().toLowerCase();

      // Fetch all active keywords for this guild
      const keywords = await Keywords.find({
        guildId: message.guild.id,
        isActive: true,
      });

      for (const kw of keywords) {
        const trigger = kw.trigger.toLowerCase().trim();

        if (content === trigger || content.startsWith(trigger)) {
          // ── Build response ───────────────────
          const payload = {};

          if (kw.response) payload.content = kw.response;
          if (kw.imageUrl) {
            payload.files = [{ attachment: kw.imageUrl }];
          }

          if (!payload.content && !payload.files) continue;

          await message.channel.send(payload).catch(() => {});

          // ── Update usage stats ───────────────
          await Keywords.findByIdAndUpdate(kw._id, { $inc: { usageCount: 1 } });
          await Statistics.increment(message.guild.id, { keywordsTriggered: 1 });

          await logsSystem.keyword(
            message.guild.id,
            `كلمة مفتاحية تم تشغيلها: "${kw.trigger}"`,
            message.author.id,
            { trigger: kw.trigger, channel: message.channel.name }
          );

          return true;
        }
      }

      return false;
    } catch (err) {
      logger.error('KeywordsSystem.handle error:', err.message);
      return false;
    }
  }

  /**
   * Create a new keyword trigger.
   */
  static async create({ guildId, trigger, response, imageUrl, createdBy }) {
    return Keywords.create({
      guildId,
      trigger: trigger.toLowerCase().trim(),
      response: response || null,
      imageUrl: imageUrl || null,
      createdBy,
    });
  }

  /**
   * Get all keywords for a guild.
   */
  static async getAll(guildId) {
    return Keywords.find({ guildId }).sort({ createdAt: -1 });
  }

  /**
   * Delete a keyword by trigger.
   */
  static async delete(guildId, trigger) {
    return Keywords.findOneAndDelete({ guildId, trigger: trigger.toLowerCase().trim() });
  }

  /**
   * Toggle keyword active state.
   */
  static async toggle(guildId, trigger) {
    const kw = await Keywords.findOne({ guildId, trigger: trigger.toLowerCase().trim() });
    if (!kw) return null;
    kw.isActive = !kw.isActive;
    await kw.save();
    return kw;
  }

  /**
   * Update keyword response/image.
   */
  static async update(guildId, trigger, { response, imageUrl }) {
    return Keywords.findOneAndUpdate(
      { guildId, trigger: trigger.toLowerCase().trim() },
      { response: response ?? null, imageUrl: imageUrl ?? null },
      { new: true }
    );
  }
}

module.exports = KeywordsSystem;
