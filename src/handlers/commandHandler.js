// ==========================================
//   Command Handler
//   Loads all slash commands from /commands directory
// ==========================================

const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');
const logger = require('../utils/logger');

/**
 * Recursively load all command files from the commands directory.
 * Commands are stored in client.commands (Collection).
 *
 * @param {Client} client
 */
function loadCommands(client) {
  client.commands = new Collection();

  const commandsPath = path.join(__dirname, '..', 'commands');
  const categories = fs.readdirSync(commandsPath);

  let loaded = 0;
  let failed = 0;

  for (const category of categories) {
    const categoryPath = path.join(commandsPath, category);
    if (!fs.statSync(categoryPath).isDirectory()) continue;

    const commandFiles = fs.readdirSync(categoryPath).filter(f => f.endsWith('.js'));

    for (const file of commandFiles) {
      const filePath = path.join(categoryPath, file);
      try {
        const command = require(filePath);

        // Validate command structure
        if (!command.data || !command.execute) {
          logger.warn(`Command ${file} is missing 'data' or 'execute' — skipped`);
          failed++;
          continue;
        }

        client.commands.set(command.data.name, command);
        logger.info(`Loaded command: /${command.data.name} [${category}]`);
        loaded++;
      } catch (err) {
        logger.error(`Failed to load command ${file}: ${err.message}`);
        failed++;
      }
    }
  }

  logger.success(`Commands loaded: ${loaded} success, ${failed} failed`);
}

module.exports = { loadCommands };
