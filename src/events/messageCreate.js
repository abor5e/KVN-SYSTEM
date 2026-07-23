// ==========================================
//   MessageCreate Event
//   Handles:
//   - ProBot transfer monitoring
//   - Custom keyword triggers
// ==========================================

const { model: Systems } = require('../database/models/Systems');
const Settings = require('../database/models/Settings');
const { processProBotMessage } = require('../systems/ads/payment');
const config = require('../config/config');
const logger = require('../utils/logger');

module.exports = {
  name: 'messageCreate',
  once: false,

  async execute(message, client) {
    // Ignore DMs and bot's own messages (but NOT all bots — we need ProBot)
    if (!message.guild) return;
    if (message.author.id === client.user.id) return;

    const guildId = message.guild.id;

    try {
      // ──────────────────────────────────────
      //   1. ProBot Transfer Monitoring
      // ──────────────────────────────────────
      if (message.author.id === config.probot.userId) {
        // Check if this message is in the payment channel
        const settings = await Settings.findOne({ guildId });

        if (settings?.channels?.payment && message.channel.id === settings.channels.payment) {
          const paymentsEnabled = await Systems.isEnabled(guildId, 'payments');
          if (!paymentsEnabled) return;

          await processProBotMessage(message, client, client.systems.logs);
        }
        return; // Don't process ProBot messages for keywords
      }

      // ──────────────────────────────────────
      //   2. Keyword Triggers
      // ──────────────────────────────────────
      if (!message.author.bot) {
        const keywordsEnabled = await Systems.isEnabled(guildId, 'keywords');
        if (!keywordsEnabled) return;

        await client.systems.keywords.handle(message, client.systems.logs);
      }

    } catch (err) {
      logger.error(`messageCreate error in guild ${guildId}: ${err.message}`);
    }
  },
};
