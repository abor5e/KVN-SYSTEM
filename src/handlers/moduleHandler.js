// ==========================================
//   Module Handler
//   Initializes all bot systems/modules
//   and attaches them to the client
// ==========================================

const LogsSystem = require('../systems/logs/LogsSystem');
const AdsSystem = require('../systems/ads/AdsSystem');
const KeywordsSystem = require('../systems/keywords/KeywordsSystem');
const CouponsSystem = require('../systems/coupons/CouponsSystem');
const logger = require('../utils/logger');

/**
 * Initialize all bot systems and attach to client.
 * Systems are accessible via client.systems.*
 *
 * @param {Client} client
 */
function initModules(client) {
  // ── Initialize Logs System first (others depend on it) ───
  const logsSystem = new LogsSystem(client);

  // ── Initialize all systems ────────────────
  const adsSystem = new AdsSystem(client, logsSystem);

  // Attach to client for access from events/commands
  client.systems = {
    logs: logsSystem,
    ads: adsSystem,
    keywords: KeywordsSystem,   // Static class
    coupons: CouponsSystem,     // Static class
  };

  logger.success('All systems initialized and attached to client');
}

module.exports = { initModules };
