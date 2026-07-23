// ==========================================
//   /keywords — Custom Keyword System
//   Create triggers that auto-respond with text/images
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const KeywordsSystem = require('../../systems/keywords/KeywordsSystem');
const { success, error } = require('../../utils/embeds');
const { isAdmin, denyAccess } = require('../../utils/permissions');

module.exports = {
  adminOnly: true,
  system: 'keywords',

  data: new SlashCommandBuilder()
    .setName('keywords')
    .setDescription('🔑 إدارة الكلمات المفتاحية التلقائية')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    .addSubcommand(sub => sub
      .setName('add')
      .setDescription('إضافة كلمة مفتاحية جديدة')
      .addStringOption(opt => opt.setName('trigger').setDescription('الكلمة أو العبارة المشغِّلة').setRequired(true))
      .addStringOption(opt => opt.setName('response').setDescription('الرد النصي (اختياري)'))
      .addStringOption(opt => opt.setName('image_url').setDescription('رابط الصورة المرفقة (اختياري)'))
    )

    .addSubcommand(sub => sub
      .setName('delete')
      .setDescription('حذف كلمة مفتاحية')
      .addStringOption(opt => opt.setName('trigger').setDescription('الكلمة المراد حذفها').setRequired(true))
    )

    .addSubcommand(sub => sub
      .setName('toggle')
      .setDescription('تفعيل أو تعطيل كلمة مفتاحية')
      .addStringOption(opt => opt.setName('trigger').setDescription('الكلمة').setRequired(true))
    )

    .addSubcommand(sub => sub
      .setName('edit')
      .setDescription('تعديل رد أو صورة كلمة مفتاحية')
      .addStringOption(opt => opt.setName('trigger').setDescription('الكلمة').setRequired(true))
      .addStringOption(opt => opt.setName('response').setDescription('الرد الجديد (اتركه فارغاً لإزالته)'))
      .addStringOption(opt => opt.setName('image_url').setDescription('رابط الصورة الجديدة (اتركه فارغاً لإزالتها)'))
    )

    .addSubcommand(sub => sub
      .setName('list')
      .setDescription('عرض جميع الكلمات المفتاحية')
    ),

  async execute(interaction, client) {
    // Non-admin: inform them it's admin only
    if (!(await isAdmin(interaction.member))) {
      return interaction.reply({
        content: '❌ هذا الأمر للإدارة فقط.',
        ephemeral: true,
      });
    }

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    await interaction.deferReply({ ephemeral: true });

    switch (sub) {
      // ────────────────────────────────────────
      case 'add': {
        const trigger = interaction.options.getString('trigger');
        const response = interaction.options.getString('response') || null;
        const imageUrl = interaction.options.getString('image_url') || null;

        if (!response && !imageUrl) {
          return interaction.editReply({ embeds: [error('خطأ', 'يجب تحديد رد نصي أو رابط صورة على الأقل.')] });
        }

        try {
          await KeywordsSystem.create({ guildId, trigger, response, imageUrl, createdBy: interaction.user.id });
          await client.systems.logs.keyword(guildId, `إضافة كلمة: ${trigger}`, interaction.user.id, {});
          return interaction.editReply({ embeds: [success('تم الإضافة', `تم إضافة الكلمة: \`${trigger}\``)] });
        } catch (err) {
          if (err.code === 11000) {
            return interaction.editReply({ embeds: [error('موجودة', `الكلمة \`${trigger}\` موجودة بالفعل.`)] });
          }
          throw err;
        }
      }

      // ────────────────────────────────────────
      case 'delete': {
        const trigger = interaction.options.getString('trigger');
        const deleted = await KeywordsSystem.delete(guildId, trigger);
        if (!deleted) return interaction.editReply({ embeds: [error('غير موجود', `الكلمة \`${trigger}\` غير موجودة.`)] });

        await client.systems.logs.keyword(guildId, `حذف كلمة: ${trigger}`, interaction.user.id, {});
        return interaction.editReply({ embeds: [success('تم الحذف', `تم حذف الكلمة \`${trigger}\`.`)] });
      }

      // ────────────────────────────────────────
      case 'toggle': {
        const trigger = interaction.options.getString('trigger');
        const kw = await KeywordsSystem.toggle(guildId, trigger);
        if (!kw) return interaction.editReply({ embeds: [error('غير موجود', `الكلمة \`${trigger}\` غير موجودة.`)] });

        return interaction.editReply({
          embeds: [success('تم التحديث', `الكلمة \`${kw.trigger}\` الآن: ${kw.isActive ? '✅ مفعلة' : '❌ معطلة'}`)],
        });
      }

      // ────────────────────────────────────────
      case 'edit': {
        const trigger = interaction.options.getString('trigger');
        const response = interaction.options.getString('response');
        const imageUrl = interaction.options.getString('image_url');

        const updated = await KeywordsSystem.update(guildId, trigger, {
          response: response ?? undefined,
          imageUrl: imageUrl ?? undefined,
        });
        if (!updated) return interaction.editReply({ embeds: [error('غير موجود', `الكلمة \`${trigger}\` غير موجودة.`)] });

        return interaction.editReply({ embeds: [success('تم التعديل', `تم تحديث الكلمة \`${trigger}\`.`)] });
      }

      // ────────────────────────────────────────
      case 'list': {
        const keywords = await KeywordsSystem.getAll(guildId);
        if (!keywords.length) return interaction.editReply({ content: '📭 لا توجد كلمات مفتاحية بعد.' });

        const lines = keywords.map((kw, i) => {
          const state = kw.isActive ? '✅' : '❌';
          const type = [kw.response ? '💬' : '', kw.imageUrl ? '🖼️' : ''].filter(Boolean).join('');
          return `${i + 1}. ${state} \`${kw.trigger}\` ${type} — استُخدم ${kw.usageCount} مرة`;
        });

        return interaction.editReply({
          embeds: [{
            title: `🔑 الكلمات المفتاحية (${keywords.length})`,
            description: lines.join('\n').slice(0, 4000),
            color: 0x5865F2,
            timestamp: new Date(),
          }],
        });
      }
    }
  },
};
