// ==========================================
//   Logger Utility
//   Handles console and file logging
// ==========================================

const chalk = require('chalk');
const fs = require('fs');
const path = require('path');

// ── Ensure logs directory exists ──────────
const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// ── Get current timestamp ─────────────────
function getTimestamp() {
  return new Date().toISOString().replace('T', ' ').split('.')[0];
}

// ── Write to log file ─────────────────────
function writeToFile(level, message) {
  const logFile = path.join(logsDir, `${new Date().toISOString().split('T')[0]}.log`);
  const logLine = `[${getTimestamp()}] [${level.toUpperCase()}] ${message}\n`;
  fs.appendFileSync(logFile, logLine, 'utf8');
}

// ── Format message for console ────────────
function format(level, message, ...args) {
  const ts = chalk.gray(`[${getTimestamp()}]`);
  const extraArgs = args.length ? '\n' + args.map(a => JSON.stringify(a, null, 2)).join('\n') : '';

  const levelFormatters = {
    error:   (m) => `${ts} ${chalk.red('[ERROR]')} ${chalk.red(m)}`,
    warn:    (m) => `${ts} ${chalk.yellow('[WARN]')} ${chalk.yellow(m)}`,
    info:    (m) => `${ts} ${chalk.cyan('[INFO]')} ${m}`,
    debug:   (m) => `${ts} ${chalk.gray('[DEBUG]')} ${chalk.gray(m)}`,
    success: (m) => `${ts} ${chalk.green('[SUCCESS]')} ${chalk.green(m)}`,
    cmd:     (m) => `${ts} ${chalk.magenta('[CMD]')} ${m}`,
    event:   (m) => `${ts} ${chalk.blue('[EVENT]')} ${m}`,
    db:      (m) => `${ts} ${chalk.yellow('[DB]')} ${m}`,
  };

  const formatter = levelFormatters[level] || levelFormatters.info;
  return formatter(message) + extraArgs;
}

// ── Logger Object ─────────────────────────
const logger = {
  error: (message, ...args) => {
    console.error(format('error', message, ...args));
    writeToFile('error', message);
  },
  warn: (message, ...args) => {
    console.warn(format('warn', message, ...args));
    writeToFile('warn', message);
  },
  info: (message, ...args) => {
    console.log(format('info', message, ...args));
    writeToFile('info', message);
  },
  debug: (message, ...args) => {
    if (process.env.LOG_LEVEL === 'debug') {
      console.log(format('debug', message, ...args));
    }
  },
  success: (message, ...args) => {
    console.log(format('success', message, ...args));
    writeToFile('info', `[SUCCESS] ${message}`);
  },
  cmd: (message, ...args) => {
    console.log(format('cmd', message, ...args));
    writeToFile('info', `[CMD] ${message}`);
  },
  event: (message, ...args) => {
    console.log(format('event', message, ...args));
  },
  db: (message, ...args) => {
    console.log(format('db', message, ...args));
    writeToFile('info', `[DB] ${message}`);
  },
};

module.exports = logger;
