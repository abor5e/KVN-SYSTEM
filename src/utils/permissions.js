// ==========================================
//   Permissions Utility
//   Checks if a user has admin access
// ==========================================

const { PermissionFlagsBits } = require('discord.js');
const Settings = require('../database/models/Settings');

/**
 * Check if a guild member has admin privileges.
 * Admin = has Administrator permission OR has an admin role from DB settings.
 *
 * @param {GuildMember} member - The Discord guild member to check
 * @returns {Promise<boolean>}
 */
async function isAdmin(member) {
  // Discord Administrators always pass
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  // Check for configured admin roles in DB
  try {
    const settings = await Settings.findOne({ guildId: member.guild.id });
    if (!settings || !settings.adminRoles?.length) return false;

    return member.roles.cache.some(role => settings.adminRoles.includes(role.id));
  } catch {
    return false;
  }
}

/**
 * Reply to an interaction with an "access denied" Ephemeral message.
 *
 * @param {Interaction} interaction
 */
async function denyAccess(interaction) {
  const payload = {
    content: '❌ **ليس لديك صلاحية لاستخدام هذا الأمر.**',
    ephemeral: true,
  };

  if (interaction.deferred || interaction.replied) {
    await interaction.editReply(payload);
  } else {
    await interaction.reply(payload);
  }
}

module.exports = { isAdmin, denyAccess };
