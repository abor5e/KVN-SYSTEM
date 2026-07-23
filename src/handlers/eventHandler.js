// ==========================================
//   Event Handler
//   Loads all event files from /events directory
// ==========================================

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');

/**
 * Load all event listeners from the events directory.
 * Each event file exports { name, once, execute }.
 *
 * @param {Client} client
 */
function loadEvents(client) {
  const eventsPath = path.join(__dirname, '..', 'events');
  const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));

  let loaded = 0;

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    try {
      const event = require(filePath);

      if (!event.name || !event.execute) {
        logger.warn(`Event ${file} is missing 'name' or 'execute' — skipped`);
        continue;
      }

      if (event.once) {
        // Fire only once (e.g. 'ready')
        client.once(event.name, (...args) => event.execute(...args, client));
      } else {
        client.on(event.name, (...args) => event.execute(...args, client));
      }

      logger.info(`Loaded event: ${event.name}`);
      loaded++;
    } catch (err) {
      logger.error(`Failed to load event ${file}: ${err.message}`);
    }
  }

  logger.success(`Events loaded: ${loaded}`);
}

module.exports = { loadEvents };
