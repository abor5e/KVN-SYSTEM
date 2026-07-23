// ==========================================
//   Bot Entry Point
//   Loads handlers, connects to DB, and logs in
// ==========================================

require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { connectDatabase } = require('./database/connection');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const { initModules } = require('./handlers/moduleHandler');
const logger = require('./utils/logger');
const config = require('./config/config');

// ── Validate required environment variables ──
const REQUIRED_ENV = ['DISCORD_TOKEN', 'CLIENT_ID', 'MONGODB_URI'];
for (const key of REQUIRED_ENV) {
  if (!process.env[key]) {
    logger.error(`Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

// ── Create Discord Client ─────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Message, Partials.Channel],
});

// ── Bootstrap ─────────────────────────────
async function main() {
  logger.info('🚀 Starting Discord Bot...');

  // 1. Connect to MongoDB
  await connectDatabase();

  // 2. Load bot systems/modules
  initModules(client);

  // 3. Load commands
  loadCommands(client);

  // 4. Load events
  loadEvents(client);

  // 5. Login to Discord
  await client.login(config.bot.token);
}

main().catch(err => {
  logger.error('Fatal startup error:', err.message);
  process.exit(1);
});

// ── Global Error Handlers ─────────────────
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason?.message || reason);
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception:', err.message);
  process.exit(1);
});

process.on('SIGTERM', () => {
  logger.info('Received SIGTERM. Shutting down gracefully...');
  client.destroy();
  process.exit(0);
});
