// ==========================================
//   /coupons — Coupon System Management
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const CouponsSystem = require('../../systems/coupons/CouponsSystem');
const { success, error } = require('../../utils/embeds');
const { isAdmin, denyAccess } = require('../../utils/permissions');

module.exports = {
  adminOnly: true,
  system: 'coupons',

  data: new SlashCommandBuilder()
    .setName('coupons')
    .setDescription('🎟️ إدارة كوبونات الخصم')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    // ── إنشاء كوبون ──────────────────────────
    .addSubcommand(sub => sub
      .setName('create')
      .setDescription('إنشاء كوبون خصم جديد')
      .addStringOption(opt => opt.setName('code').setDescription('كود الكوبون').setRequired(true).setMinLength(3).setMaxLength(30))
      .addStringOption(opt => opt.setName('type').setDescription('نوع الخصم').setRequired(true)
        .addChoices({ name: '📉 نسبة مئوية (%)', value: 'percentage' }, { name: '💰 مبلغ ثابت (C)', value: 'fixed' }))
      .addNumberOption(opt => opt.setName('value').setDescription('قيمة الخصم').setRequired(true).setMinValue(1))
      .addIntegerOption(opt => opt.setName('max_uses').setDescription('الحد الأقصى للاستخدامات (اتركه فارغاً = غير محدود)').setMinValue(1))
      .addStringOption(opt => opt.setName('expires').setDescription('تاريخ الانتهاء (مثال: 2025-12-31) أو فارغ = لا تنتهي'))
      .addBooleanOption(opt => opt.setName('once_per_member').setDescription('مرة واحدة لكل عضو؟'))
    )

    // ── حذف كوبون ────────────────────────────
    .addSubcommand(sub => sub
      .setName('delete')
      .setDescription('حذف كوبون')
      .addStringOption(opt => opt.setName('code').setDescription('كود الكوبون').setRequired(true))
    )

    // ── تفعيل/تعطيل كوبون ───────────────────
    .addSubcommand(sub => sub
      .setName('toggle')
      .setDescription('تفعيل أو تعطيل كوبون')
      .addStringOption(opt => opt.setName('code').setDescription('كود الكوبون').setRequired(true))
    )

    // ── تعديل كوبون ──────────────────────────
    .addSubcommand(sub => sub
      .setName('edit')
      .setDescription('تعديل قيمة كوبون')
      .addStringOption(opt => opt.setName('code').setDescription('كود الكوبون').setRequired(true))
      .addNumberOption(opt => opt.setName('value').setDescription('القيمة الجديدة').setMinValue(1))
      .addIntegerOption(opt => opt.setName('max_uses').setDescription('الحد الأقصى الجديد'))
    )

    // ── عرض الكوبونات ────────────────────────
    .addSubcommand(sub => sub
      .setName('list')
      .setDescription('عرض جميع الكوبونات')
    )

    // ── معلومات كوبون محدد ───────────────────
    .addSubcommand(sub => sub
      .setName('info')
      .setDescription('عرض معلومات كوبون محدد')
      .addStringOption(opt => opt.setName('code').setDescription('كود الكوبون').setRequired(true))
    ),

  async execute(interaction, client) {
    if (!(await isAdmin(interaction.member))) return denyAccess(interaction);

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    await interaction.deferReply({ ephemeral: true });

    switch (sub) {
      // ────────────────────────────────────────
      case 'create': {
        const code = interaction.options.getString('code');
        const type = interaction.options.getString('type');
        const value = interaction.options.getNumber('value');
        const maxUses = interaction.options.getInteger('max_uses') || null;
        const expiresStr = interaction.options.getString('expires') || null;
        const oncePerMember = interaction.options.getBoolean('once_per_member') || false;

        let expiresAt = null;
        if (expiresStr) {
          expiresAt = new Date(expiresStr);
          if (isNaN(expiresAt.getTime())) {
            return interaction.editReply({ embeds: [error('تاريخ غير صالح', 'استخدم الصيغة: `YYYY-MM-DD`')] });
          }
        }

        try {
          const coupon = await CouponsSystem.create({
            guildId, code, discountType: type, discountValue: value,
            expiresAt, maxUses, oncePerMember, createdBy: interaction.user.id,
          });

          await client.systems.logs.coupon(guildId, `إنشاء كوبون: ${code}`, interaction.user.id, { code, type, value });
          return interaction.editReply({ embeds: [success('تم الإنشاء', CouponsSystem.format(coupon))] });
        } catch (err) {
          if (err.code === 11000) {
            return interaction.editReply({ embeds: [error('الكوبون موجود', `الكوبون \`${code.toUpperCase()}\` موجود بالفعل.`)] });
          }
          throw err;
        }
      }

      // ────────────────────────────────────────
      case 'delete': {
        const code = interaction.options.getString('code');
        const deleted = await CouponsSystem.delete(guildId, code);
        if (!deleted) return interaction.editReply({ embeds: [error('غير موجود', `الكوبون \`${code.toUpperCase()}\` غير موجود.`)] });

        await client.systems.logs.coupon(guildId, `حذف كوبون: ${code}`, interaction.user.id, {});
        return interaction.editReply({ embeds: [success('تم الحذف', `تم حذف الكوبون \`${code.toUpperCase()}\` بنجاح.`)] });
      }

      // ────────────────────────────────────────
      case 'toggle': {
        const code = interaction.options.getString('code');
        const coupon = await CouponsSystem.toggle(guildId, code);
        if (!coupon) return interaction.editReply({ embeds: [error('غير موجود', `الكوبون \`${code.toUpperCase()}\` غير موجود.`)] });

        await client.systems.logs.coupon(guildId, `${coupon.isActive ? 'تفعيل' : 'تعطيل'} كوبون: ${code}`, interaction.user.id, {});
        return interaction.editReply({
          embeds: [success('تم التحديث', `الكوبون \`${coupon.code}\` الآن: ${coupon.isActive ? '✅ مفعل' : '❌ معطل'}`)],
        });
      }

      // ────────────────────────────────────────
      case 'edit': {
        const code = interaction.options.getString('code');
        const value = interaction.options.getNumber('value');
        const maxUses = interaction.options.getInteger('max_uses');

        const coupon = await CouponsSystem.getByCode(guildId, code);
        if (!coupon) return interaction.editReply({ embeds: [error('غير موجود', `الكوبون \`${code.toUpperCase()}\` غير موجود.`)] });

        if (value !== null && value !== undefined) coupon.discountValue = value;
        if (maxUses !== null && maxUses !== undefined) coupon.maxUses = maxUses;
        await coupon.save();

        await client.systems.logs.coupon(guildId, `تعديل كوبون: ${code}`, interaction.user.id, {});
        return interaction.editReply({ embeds: [success('تم التعديل', CouponsSystem.format(coupon))] });
      }

      // ────────────────────────────────────────
      case 'list': {
        const coupons = await CouponsSystem.getAll(guildId);
        if (!coupons.length) return interaction.editReply({ content: '📭 لا توجد كوبونات بعد.' });

        const lines = coupons.map((c, i) => {
          const status = c.isActive ? '✅' : '❌';
          const discount = c.discountType === 'percentage' ? `${c.discountValue}%` : `${c.discountValue} C`;
          return `${i + 1}. ${status} \`${c.code}\` — ${discount} | استخدم ${c.usedCount} مرة`;
        });

        return interaction.editReply({
          embeds: [{ title: `🎟️ الكوبونات (${coupons.length})`, description: lines.join('\n').slice(0, 4000), color: 0x5865F2, timestamp: new Date() }],
        });
      }

      // ────────────────────────────────────────
      case 'info': {
        const code = interaction.options.getString('code');
        const coupon = await CouponsSystem.getByCode(guildId, code);
        if (!coupon) return interaction.editReply({ embeds: [error('غير موجود', `الكوبون \`${code.toUpperCase()}\` غير موجود.`)] });

        return interaction.editReply({
          embeds: [{ title: `🎟️ معلومات الكوبون`, description: CouponsSystem.format(coupon), color: 0x5865F2, timestamp: new Date() }],
        });
      }
    }
  },
};
