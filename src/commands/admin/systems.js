// ==========================================
//   /systems — Toggle Bot Systems On/Off
//   Enable or disable any system without restart
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { model: Systems, SYSTEM_NAMES } = require('../../database/models/Systems');
const { success } = require('../../utils/embeds');
const { isAdmin, denyAccess } = require('../../utils/permissions');

const SYSTEM_LABELS = {
  ads:      '📢 الإعلانات',
  payments: '💰 التحويلات',
  coupons:  '🎟️ الكوبونات',
  keywords: '🔑 الكلمات المفتاحية',
  say:      '💬 أمر /say',
};

module.exports = {
  adminOnly: true,

  data: new SlashCommandBuilder()
    .setName('systems')
    .setDescription('⚙️ تفعيل أو تعطيل أنظمة البوت')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand(sub => sub
      .setName('toggle')
      .setDescription('تفعيل أو تعطيل نظام')
      .addStringOption(opt => opt
        .setName('system')
        .setDescription('النظام المراد تغيير حالته')
        .setRequired(true)
        .addChoices(...SYSTEM_NAMES.map(s => ({ name: SYSTEM_LABELS[s] || s, value: s })))
      )
    )

    .addSubcommand(sub => sub
      .setName('status')
      .setDescription('عرض حالة جميع الأنظمة')
    ),

  async execute(interaction, client) {
    if (!(await isAdmin(interaction.member))) return denyAccess(interaction);

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    await interaction.deferReply({ ephemeral: true });

    const doc = await Systems.getOrCreate(guildId);

    if (sub === 'toggle') {
      const system = interaction.options.getString('system');
      doc[system] = !doc[system];
      await doc.save();

      const label = SYSTEM_LABELS[system] || system;
      const state = doc[system] ? '✅ مفعل' : '❌ معطل';

      await client.systems.logs.system(guildId, `${doc[system] ? 'تفعيل' : 'تعطيل'} نظام: ${label}`, interaction.user.id, {});

      return interaction.editReply({
        embeds: [success('تم التحديث', `**${label}** الآن: **${state}**`)],
      });
    }

    if (sub === 'status') {
      const lines = SYSTEM_NAMES.map(s => {
        const state = doc[s] ? '✅ مفعل' : '❌ معطل';
        return `${SYSTEM_LABELS[s] || s}: ${state}`;
      });

      return interaction.editReply({
        embeds: [{
          title: '⚙️ حالة الأنظمة',
          description: lines.join('\n'),
          color: 0x5865F2,
          timestamp: new Date(),
        }],
      });
    }
  },
};
