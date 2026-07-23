// ==========================================
//   Ready Event
//   Fires once when the bot connects to Discord
// ==========================================

const { ActivityType } = require('discord.js');
const logger = require('../utils/logger');

module.exports = {
  name: 'ready',
  once: true, // Fire only once

  async execute(client) {
    logger.success(`✅ Logged in as ${client.user.tag}`);
    logger.info(`📊 Serving ${client.guilds.cache.size} guilds | ${client.users.cache.size} users`);

    // ── Set bot activity ──────────────────────
    client.user.setPresence({
      activities: [
        {
          name: '📢 لوحة الإعلانات',
          type: ActivityType.Watching,
        },
      ],
      status: 'online',
    });

    logger.info(`🎯 Slash commands registered: ${client.commands?.size || 0}`);
  },
};
