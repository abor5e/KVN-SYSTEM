// ==========================================
//   Bot Configuration File
//   All static settings are defined here.
//   Dynamic settings are stored in MongoDB.
// ==========================================

module.exports = {
  // ── Bot Info ──────────────────────────────
  bot: {
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    guildId: process.env.GUILD_ID || null, // null = global commands
  },

  // ── Database ──────────────────────────────
  database: {
    uri: process.env.MONGODB_URI,
    options: {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    },
  },

  // ── Logging ───────────────────────────────
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    // Colors for console output
    colors: {
      error: 'red',
      warn: 'yellow',
      info: 'cyan',
      debug: 'gray',
      success: 'green',
    },
  },

  // ── ProBot Settings ───────────────────────
  probot: {
    // ProBot's official User ID on Discord
    userId: '282859044593598464',
    // Keywords to detect in ProBot's transfer messages (Arabic & English)
    transferKeywords: ['تم التحويل', 'transfer', 'تم إضافة', 'received'],
    // Regex to extract amount from ProBot message
    amountRegex: /(\d+(?:\.\d+)?)\s*C/i,
    // Message indicating insufficient balance
    failKeywords: ['رصيد غير كافٍ', 'insufficient', 'فشل', 'failed'],
  },

  // ── Permissions ───────────────────────────
  permissions: {
    // Roles that can use admin commands (fetched from DB, this is fallback)
    adminRoles: [],
    // Discord permission required for admin commands
    adminPermission: 'Administrator',
  },

  // ── Default Prices (initial values, editable via bot) ─────────────────
  defaultPrices: {
    normal: 10,     // إعلان عادي
    here: 20,       // إعلان @here
    everyone: 40,   // إعلان @everyone
  },

  // ── Ad Types Configuration ─────────────────
  // To add a new ad type: add an entry here and it will auto-appear in the menu
  adTypes: [
    {
      value: 'normal',
      label: '📢 إعلان عادي',
      description: 'إعلان بدون منشن',
      mention: null, // No mention
      emoji: '📢',
    },
    {
      value: 'here',
      label: '🔔 إعلان @here',
      description: 'إعلان مع منشن @here',
      mention: '@here',
      emoji: '🔔',
    },
    {
      value: 'everyone',
      label: '📣 إعلان @everyone',
      description: 'إعلان مع منشن @everyone',
      mention: '@everyone',
      emoji: '📣',
    },
  ],

  // ── Forbidden Patterns in Ads ─────────────
  adForbiddenPatterns: [
    /@everyone/gi,
    /@here/gi,
    /<@[!&]?\d+>/g,          // User/role mentions
    /https?:\/\/[^\s]+/gi,   // Links (configurable)
  ],

  // ── Order Settings ────────────────────────
  orders: {
    // Time in minutes before a pending order expires
    expiryMinutes: 30,
    // Prefix for order IDs
    idPrefix: 'ORD',
  },

  // ── Embed Colors ──────────────────────────
  colors: {
    primary: 0x5865F2,    // Discord Blurple
    success: 0x57F287,    // Green
    error: 0xED4245,      // Red
    warning: 0xFEE75C,    // Yellow
    info: 0x5865F2,       // Blue
    neutral: 0x2B2D31,    // Dark Gray
  },
};
