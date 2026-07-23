// ==========================================
//   /say — Send a message as the bot
//   Supports: text only, image only, or both
//   Admin only. Does not show who ran the command.
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { model: Systems } = require('../../database/models/Systems');
const { isAdmin, denyAccess } = require('../../utils/permissions');

module.exports = {
  adminOnly: true,
  system: 'say',

  data: new SlashCommandBuilder()
    .setName('say')
    .setDescription('💬 إرسال رسالة من البوت')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption(opt => opt
      .setName('channel')
      .setDescription('القناة التي ستُرسل فيها الرسالة (الافتراضي: القناة الحالية)')
    )
    .addStringOption(opt => opt
      .setName('message')
      .setDescription('نص الرسالة (اختياري إذا أضفت صورة)')
      .setMaxLength(2000)
    )
    .addAttachmentOption(opt => opt
      .setName('image')
      .setDescription('صورة مرفقة (اختياري)')
    ),

  async execute(interaction, client) {
    if (!(await isAdmin(interaction.member))) return denyAccess(interaction);

    const sayEnabled = await Systems.isEnabled(interaction.guild.id, 'say');
    if (!sayEnabled) {
      return interaction.reply({ content: '❌ نظام /say معطل حالياً.', ephemeral: true });
    }

    const message = interaction.options.getString('message');
    const image = interaction.options.getAttachment('image');
    const channel = interaction.options.getChannel('channel') || interaction.channel;

    // Validate: at least one of message or image
    if (!message && !image) {
      return interaction.reply({
        content: '❌ يجب إدخال نص أو صورة على الأقل.',
        ephemeral: true,
      });
    }

    // ── Build payload ─────────────────────────
    const payload = {};
    if (message) payload.content = message;
    if (image) payload.files = [{ attachment: image.url, name: image.name }];

    // ── Send and acknowledge ──────────────────
    try {
      await channel.send(payload);

      // Ephemeral reply so no one sees the command was used
      await interaction.reply({
        content: `✅ تم إرسال الرسالة في ${channel}.`,
        ephemeral: true,
      });

      await client.systems.logs.adminCmd(
        interaction.guild.id,
        `استخدام /say في ${channel.name}`,
        interaction.user.id,
        { channel: channel.name, hasText: !!message, hasImage: !!image }
      );
    } catch (err) {
      await interaction.reply({
        content: `❌ فشل الإرسال: ${err.message}`,
        ephemeral: true,
      });
    }
  },
};
