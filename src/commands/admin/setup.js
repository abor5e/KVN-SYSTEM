// ==========================================
//   /setup — Admin Bot Setup Command
//   Configure channels, roles, and store info
// ==========================================

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const Settings = require('../../database/models/Settings');
const Prices = require('../../database/models/Prices');
const config = require('../../config/config');
const { success, error } = require('../../utils/embeds');
const { isAdmin, denyAccess } = require('../../utils/permissions');

module.exports = {
  adminOnly: true,

  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('⚙️ إعداد البوت وتكوين القنوات والمعلومات')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)

    // ── إرسال لوحة الإعلانات ─────────────────
    .addSubcommand(sub => sub
      .setName('panel')
      .setDescription('📋 إرسال لوحة شراء الإعلانات إلى القناة المحددة')
      .addChannelOption(opt => opt
        .setName('channel')
        .setDescription('القناة التي ستُرسل فيها اللوحة')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(true)
      )
    )

    // ── تعيين القنوات ─────────────────────────
    .addSubcommand(sub => sub
      .setName('channels')
      .setDescription('📌 تعيين القنوات المستخدمة من البوت')
      .addChannelOption(opt => opt
        .setName('ads')
        .setDescription('قناة نشر الإعلانات')
        .addChannelTypes(ChannelType.GuildText)
      )
      .addChannelOption(opt => opt
        .setName('payment')
        .setDescription('قناة تحويلات ProBot')
        .addChannelTypes(ChannelType.GuildText)
      )
      .addChannelOption(opt => opt
        .setName('logs')
        .setDescription('قناة السجلات الإدارية')
        .addChannelTypes(ChannelType.GuildText)
      )
      .addChannelOption(opt => opt
        .setName('admin_notify')
        .setDescription('قناة إشعارات الإدارة عند الشراء')
        .addChannelTypes(ChannelType.GuildText)
      )
    )

    // ── تعيين معرف حساب المتجر ───────────────
    .addSubcommand(sub => sub
      .setName('store')
      .setDescription('🏪 تعيين معرف حساب المتجر لتحويلات ProBot')
      .addStringOption(opt => opt
        .setName('account_id')
        .setDescription('معرف حساب المتجر على ProBot')
        .setRequired(true)
      )
      .addStringOption(opt => opt
        .setName('instructions')
        .setDescription('تعليمات الدفع المعروضة للمستخدمين')
      )
    )

    // ── تعيين رتبة الأدمن ────────────────────
    .addSubcommand(sub => sub
      .setName('admin_role')
      .setDescription('🛡️ إضافة أو إزالة رتبة من رتب الإدارة')
      .addRoleOption(opt => opt
        .setName('role')
        .setDescription('الرتبة')
        .setRequired(true)
      )
      .addStringOption(opt => opt
        .setName('action')
        .setDescription('إضافة أو إزالة')
        .setRequired(true)
        .addChoices(
          { name: '➕ إضافة', value: 'add' },
          { name: '➖ إزالة', value: 'remove' },
        )
      )
    )

    // ── عرض الإعدادات الحالية ────────────────
    .addSubcommand(sub => sub
      .setName('info')
      .setDescription('ℹ️ عرض الإعدادات الحالية للبوت')
    ),

  async execute(interaction, client) {
    if (!(await isAdmin(interaction.member))) return denyAccess(interaction);

    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;
    await interaction.deferReply({ ephemeral: true });

    // ── Get or create settings doc ────────────
    let settings = await Settings.findOne({ guildId });
    if (!settings) settings = new Settings({ guildId });

    switch (sub) {
      // ────────────────────────────────────────
      case 'panel': {
        const channel = interaction.options.getChannel('channel');
        await client.systems.ads.sendPanel(channel);
        settings.channels.adPanel = channel.id;
        await settings.save();

        await client.systems.logs.settings(guildId, `إرسال لوحة الإعلانات`, interaction.user.id, { channel: channel.name });
        return interaction.editReply({ embeds: [success('تم الإرسال', `تم إرسال لوحة الإعلانات إلى ${channel} بنجاح.`)] });
      }

      // ────────────────────────────────────────
      case 'channels': {
        const ads = interaction.options.getChannel('ads');
        const payment = interaction.options.getChannel('payment');
        const logs = interaction.options.getChannel('logs');
        const adminNotify = interaction.options.getChannel('admin_notify');

        if (ads) settings.channels.ads = ads.id;
        if (payment) settings.channels.payment = payment.id;
        if (logs) settings.channels.logs = logs.id;
        if (adminNotify) settings.channels.adminNotify = adminNotify.id;

        await settings.save();

        const lines = [
          ads ? `📢 الإعلانات: ${ads}` : null,
          payment ? `💰 التحويلات: ${payment}` : null,
          logs ? `📋 السجلات: ${logs}` : null,
          adminNotify ? `🔔 إشعارات الإدارة: ${adminNotify}` : null,
        ].filter(Boolean);

        await client.systems.logs.settings(guildId, 'تحديث القنوات', interaction.user.id, {});
        return interaction.editReply({ embeds: [success('تم التحديث', lines.join('\n') || 'لم يتم تحديد أي قناة.')] });
      }

      // ────────────────────────────────────────
      case 'store': {
        const accountId = interaction.options.getString('account_id');
        const instructions = interaction.options.getString('instructions');
        settings.storeAccountId = accountId;
        if (instructions) settings.paymentInstructions = instructions;
        await settings.save();

        // Initialize default prices if not set
        for (const [type, price] of Object.entries(config.defaultPrices)) {
          await Prices.findOneAndUpdate(
            { guildId, adType: type },
            { $setOnInsert: { price } },
            { upsert: true, new: true }
          );
        }

        await client.systems.logs.settings(guildId, `تعيين معرف المتجر: ${accountId}`, interaction.user.id, {});
        return interaction.editReply({ embeds: [success('تم الحفظ', `معرف حساب المتجر: \`${accountId}\``)] });
      }

      // ────────────────────────────────────────
      case 'admin_role': {
        const role = interaction.options.getRole('role');
        const action = interaction.options.getString('action');

        if (action === 'add') {
          if (!settings.adminRoles.includes(role.id)) settings.adminRoles.push(role.id);
        } else {
          settings.adminRoles = settings.adminRoles.filter(r => r !== role.id);
        }
        await settings.save();

        await client.systems.logs.settings(guildId, `${action === 'add' ? 'إضافة' : 'إزالة'} رتبة إدارية: ${role.name}`, interaction.user.id, {});
        return interaction.editReply({
          embeds: [success('تم التحديث', `${action === 'add' ? '✅ أضفت' : '🗑️ أزلت'} رتبة ${role} من قائمة الإدارة.`)],
        });
      }

      // ────────────────────────────────────────
      case 'info': {
        const ch = settings.channels;
        const lines = [
          `📢 الإعلانات: ${ch.ads ? `<#${ch.ads}>` : '❌ غير محدد'}`,
          `💰 التحويلات: ${ch.payment ? `<#${ch.payment}>` : '❌ غير محدد'}`,
          `📋 السجلات: ${ch.logs ? `<#${ch.logs}>` : '❌ غير محدد'}`,
          `🔔 إشعارات الإدارة: ${ch.adminNotify ? `<#${ch.adminNotify}>` : '❌ غير محدد'}`,
          `🏪 معرف المتجر: ${settings.storeAccountId ? `\`${settings.storeAccountId}\`` : '❌ غير محدد'}`,
          `🛡️ رتب الإدارة: ${settings.adminRoles.length ? settings.adminRoles.map(r => `<@&${r}>`).join(', ') : 'لا يوجد'}`,
        ];
        return interaction.editReply({ embeds: [{ title: 'ℹ️ إعدادات البوت الحالية', description: lines.join('\n'), color: 0x5865F2, timestamp: new Date() }] });
      }
    }
  },
};
