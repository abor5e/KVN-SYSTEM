// ==========================================
//   Deploy Slash Commands to Discord
//   Run: node src/deploy-commands.js
//   Run once after adding/changing commands
// ==========================================

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const logger = require('./utils/logger');

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID; // Optional: deploy to single guild for testing

if (!token || !clientId) {
  logger.error('DISCORD_TOKEN and CLIENT_ID are required in .env');
  process.exit(1);
}

// ── Collect all command data ──────────────
const commands = [];
const commandsPath = path.join(__dirname, 'commands');

function loadCommandsFromDir(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      loadCommandsFromDir(fullPath);
    } else if (entry.name.endsWith('.js')) {
      const command = require(fullPath);
      if (command.data?.toJSON) {
        commands.push(command.data.toJSON());
        logger.info(`Queued: /${command.data.name}`);
      }
    }
  }
}

loadCommandsFromDir(commandsPath);

// ── Deploy ────────────────────────────────
const rest = new REST({ version: '10' }).setToken(token);

(async () => {
  try {
    logger.info(`Deploying ${commands.length} slash commands...`);

    let result;
    if (guildId) {
      // Guild-specific (instant update, good for testing)
      result = await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
      logger.success(`✅ Deployed ${result.length} commands to guild ${guildId}`);
    } else {
      // Global (takes up to 1 hour to propagate)
      result = await rest.put(Routes.applicationCommands(clientId), { body: commands });
      logger.success(`✅ Deployed ${result.length} commands globally`);
    }
  } catch (err) {
    logger.error('Deploy failed:', err.message);
    process.exit(1);
  }
})();
