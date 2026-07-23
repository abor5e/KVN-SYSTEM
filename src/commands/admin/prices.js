// ==========================================
//   /prices — Ad Prices Management
//   Set and view ad pricing
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const Prices = require('../../database/models/Prices');
const config = require('../../config/config');
const adTypes = require('../../systems/ads/adTypes');
const { success } = require('../../utils/embeds');
const { isAdmin, denyAccess } = require('../../utils/permissions');

module.exports = {
  adminOnly: true,

  data: new SlashCommandBuilder()
    .setName('prices')
    .setDescription('💰 إدارة أسعار الإعلانات')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand(sub => sub
      .setName('set')
      .setDescription('تعديل سعر نوع إعلان')
      .addStringOption(opt => opt
        .setName('type')
        .setDescription('نوع الإعلان')
        .setRequired(true)
        .addChoices(...adTypes.map(t => ({ name: t.label, value: t.value })))
      )
      .addIntegerOption(opt => opt
        .setName('price')
        .setDescription('السعر الجديد بالـ C')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(999999)
      )
    )

    .addSubcommand(sub => sub
      .setName('view')
      .setDescription('عرض أسعار جميع الإعلانات')
    ),

  async execute(interaction, client) {
    if (!(await isAdmin(interaction.member))) return denyAccess(interaction);

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    await interaction.deferReply({ ephemeral: true });

    if (sub === 'set') {
      const adType = interaction.options.getString('type');
      const price = interaction.options.getInteger('price');

      // Upsert price in database
      await Prices.findOneAndUpdate(
        { guildId, adType },
        { price, updatedBy: interaction.user.id },
        { upsert: true, new: true }
      );

      const label = adTypes.find(t => t.value === adType)?.label || adType;

      await client.systems.logs.settings(guildId, `تغيير سعر ${label} إلى ${price} C`, interaction.user.id, {});
      return interaction.editReply({
        embeds: [success('تم التحديث', `تم تغيير سعر **${label}** إلى \`${price} C\` بنجاح.`)],
      });
    }

    if (sub === 'view') {
      const lines = [];
      for (const type of adTypes) {
        const doc = await Prices.findOne({ guildId, adType: type.value });
        const price = doc?.price ?? config.defaultPrices[type.value] ?? '—';
        lines.push(`${type.emoji} **${type.label}:** \`${price} C\``);
      }

      return interaction.editReply({
        embeds: [{
          title: '💰 أسعار الإعلانات',
          description: lines.join('\n'),
          color: 0x5865F2,
          timestamp: new Date(),
        }],
      });
    }
  },
};
