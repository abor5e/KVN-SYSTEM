// ==========================================
//   Ads System — Core Logic
//   Handles purchase flow from start to publish
// ==========================================

const {
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} = require('discord.js');

const Orders = require('../../database/models/Orders');
const Prices = require('../../database/models/Prices');
const Settings = require('../../database/models/Settings');
const Statistics = require('../../database/models/Statistics');
const Users = require('../../database/models/Users');
const CouponsSystem = require('../coupons/CouponsSystem');
const adTypes = require('./adTypes');
const config = require('../../config/config');
const logger = require('../../utils/logger');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');

class AdsSystem {
  constructor(client, logsSystem) {
    this.client = client;
    this.logs = logsSystem;
  }

  // ──────────────────────────────────────────
  //   1. Send the Ad Purchase Panel
  // ──────────────────────────────────────────

  /**
   * Send the ad purchase panel (select menu) to a channel.
   * Called by admin via /إعلانات setup
   *
   * @param {TextChannel} channel
   */
  async sendPanel(channel) {
    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('ad_type_select')
      .setPlaceholder('🛒 اختر نوع الإعلان')
      .addOptions(
        adTypes.map(type => ({
          label: type.label,
          description: type.description,
          value: type.value,
          emoji: type.emoji,
        }))
      );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const content = [
      '# 📢 لوحة شراء الإعلانات',
      '',
      'اختر نوع الإعلان الذي تريد شراءه من القائمة أدناه.',
      'سيتم عرض السعر وتعليمات الدفع بعد الاختيار.',
    ].join('\n');

    await channel.send({ content, components: [row] });
  }

  // ──────────────────────────────────────────
  //   2. Handle Ad Type Selection
  // ──────────────────────────────────────────

  /**
   * Called when a user selects an ad type from the select menu.
   *
   * @param {StringSelectMenuInteraction} interaction
   */
  async handleTypeSelect(interaction) {
    const adTypeValue = interaction.values[0];
    const adType = adTypes.find(t => t.value === adTypeValue);
    if (!adType) return interaction.reply({ content: '❌ نوع إعلان غير صالح.', ephemeral: true });

    // ── Fetch price from DB ──────────────────
    const guildId = interaction.guild.id;
    const priceDoc = await Prices.findOne({ guildId, adType: adTypeValue });
    const price = priceDoc?.price ?? config.defaultPrices[adTypeValue] ?? 0;

    // ── Check if user has an active order ───
    const existingOrder = await Orders.findOne({
      guildId,
      userId: interaction.user.id,
      status: { $in: ['pending_payment', 'partial_payment', 'payment_received', 'pending_ad'] },
      expiresAt: { $gt: new Date() },
    });

    if (existingOrder) {
      return interaction.reply({
        content: `⚠️ **لديك طلب نشط بالفعل!**\nرقم الطلب: \`${existingOrder.orderId}\`\nأكمل طلبك الحالي أولاً أو انتظر انتهاء مدته.`,
        ephemeral: true,
      });
    }

    // ── Fetch settings ────────────────────────
    const settings = await Settings.findOne({ guildId });
    if (!settings?.storeAccountId) {
      return interaction.reply({
        content: '❌ **لم يتم إعداد معرف حساب المتجر بعد.** تواصل مع الإدارة.',
        ephemeral: true,
      });
    }

    // ── Create pending order ──────────────────
    const orderId = `${config.orders.idPrefix}-${uuidv4().split('-')[0].toUpperCase()}`;
    const expiresAt = moment().add(config.orders.expiryMinutes, 'minutes').toDate();

    const order = await Orders.create({
      orderId,
      guildId,
      userId: interaction.user.id,
      adType: adTypeValue,
      originalPrice: price,
      discount: 0,
      finalPrice: price,
      expiresAt,
    });

    await Statistics.increment(guildId, { totalOrders: 1 });
    await Users.findOneAndUpdate(
      { guildId, userId: interaction.user.id },
      { $inc: { totalOrders: 1 }, lastOrderAt: new Date() },
      { upsert: true }
    );

    await this.logs.order(guildId, `طلب إعلان جديد: ${adType.label}`, interaction.user.id, {
      orderId,
      adType: adTypeValue,
      price,
    });

    // ── Build payment info message ────────────
    const paymentInstructions = settings.paymentInstructions
      || config.defaultPrices.paymentInstructions
      || 'حوّل المبلغ عبر ProBot';

    const transferText = `C ${settings.storeAccountId} ${price}`;

    const paymentChannelId = settings.channels?.payment;
    const paymentChannelMention = paymentChannelId ? `<#${paymentChannelId}>` : 'قناة التحويل';

    // ── Coupon row ────────────────────────────
    const couponRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`apply_coupon:${orderId}`)
        .setLabel('🎟️ لديّ كوبون خصم')
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId(`confirm_order:${orderId}`)
        .setLabel('✅ تأكيد الطلب والدفع')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`cancel_order:${orderId}`)
        .setLabel('❌ إلغاء')
        .setStyle(ButtonStyle.Danger),
    );

    const content = [
      `## ${adType.emoji} ${adType.label}`,
      '',
      `> **اسم المنتج:** الإعلانات`,
      `> **نوع الإعلان:** ${adType.label}`,
      `> **السعر الحالي:** \`${price} C\``,
      '',
      '**تعليمات الدفع:**',
      paymentInstructions,
      '',
      '**نص التحويل (انسخه كما هو):**',
      '```',
      transferText,
      '```',
      '',
      `📤 بعد الدفع، توجّه إلى ${paymentChannelMention} وأرسل الأمر أعلاه.`,
      `⏳ الطلب ينتهي خلال **${config.orders.expiryMinutes} دقيقة**.`,
      `🔖 رقم الطلب: \`${orderId}\``,
    ].join('\n');

    await interaction.reply({ content, components: [couponRow], ephemeral: true });

    // ── Notify admins ─────────────────────────
    await this._notifyAdmins(interaction.guild, {
      member: interaction.member,
      adType: adType.label,
      price,
      discount: 0,
      finalPrice: price,
      orderId,
      status: '🕐 في انتظار الدفع',
    });
  }

  // ──────────────────────────────────────────
  //   3. Handle Coupon Application
  // ──────────────────────────────────────────

  async handleApplyCoupon(interaction) {
    const orderId = interaction.customId.split(':')[1];

    const modal = new ModalBuilder()
      .setCustomId(`coupon_modal:${orderId}`)
      .setTitle('🎟️ إدخال كوبون الخصم')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('coupon_code')
            .setLabel('أدخل كود الكوبون')
            .setStyle(TextInputStyle.Short)
            .setRequired(true)
            .setMinLength(3)
            .setMaxLength(30)
        )
      );

    await interaction.showModal(modal);
  }

  async handleCouponModal(interaction) {
    const orderId = interaction.customId.split(':')[1];
    const couponCode = interaction.fields.getTextInputValue('coupon_code');

    const order = await Orders.findOne({ orderId, userId: interaction.user.id });
    if (!order || !['pending_payment', 'partial_payment'].includes(order.status)) {
      return interaction.reply({ content: '❌ الطلب غير موجود أو منتهٍ.', ephemeral: true });
    }

    const result = await CouponsSystem.validate(interaction.guild.id, couponCode, interaction.user.id);
    if (!result.valid) {
      return interaction.reply({ content: `❌ **كوبون غير صالح:** ${result.reason}`, ephemeral: true });
    }

    const discount = CouponsSystem.calculateDiscount(result.coupon, order.originalPrice);
    const finalPrice = Math.max(0, order.originalPrice - discount);

    // Update order
    order.discount = discount;
    order.finalPrice = finalPrice;
    order.couponCode = couponCode.toUpperCase().trim();
    await order.save();

    await this.logs.coupon(interaction.guild.id, `كوبون مطبق: ${couponCode}`, interaction.user.id, {
      orderId,
      couponCode,
      discount,
      finalPrice,
    });

    return interaction.reply({
      content: [
        `✅ **تم تطبيق الكوبون \`${order.couponCode}\` بنجاح!**`,
        `💰 السعر الأصلي: ~~${order.originalPrice} C~~`,
        `🎟️ الخصم: **${discount} C**`,
        `✅ السعر النهائي: **${finalPrice} C**`,
        '',
        'أرسل المبلغ الجديد عبر ProBot:',
        '```',
        `C ${(await Settings.findOne({ guildId: interaction.guild.id }))?.storeAccountId} ${finalPrice}`,
        '```',
      ].join('\n'),
      ephemeral: true,
    });
  }

  // ──────────────────────────────────────────
  //   4. Handle Write Ad Button + Modal
  // ──────────────────────────────────────────

  async handleWriteAdButton(interaction) {
    const orderId = interaction.customId.split(':')[1];

    const order = await Orders.findOne({ orderId, userId: interaction.user.id });
    if (!order || order.status !== 'payment_received') {
      return interaction.reply({ content: '❌ لا يوجد طلب نشط يتطلب كتابة إعلان.', ephemeral: true });
    }

    const modal = new ModalBuilder()
      .setCustomId(`ad_content_modal:${orderId}`)
      .setTitle('✍️ كتابة الإعلان')
      .addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('ad_text')
            .setLabel('نص الإعلان')
            .setStyle(TextInputStyle.Paragraph)
            .setRequired(true)
            .setMinLength(10)
            .setMaxLength(1800)
            .setPlaceholder('اكتب نص إعلانك هنا فقط. يُمنع @everyone و@here والمنشنات والروابط.')
        )
      );

    await interaction.showModal(modal);
  }

  async handleAdContentModal(interaction) {
    const orderId = interaction.customId.split(':')[1];
    const adText = interaction.fields.getTextInputValue('ad_text');

    const order = await Orders.findOne({ orderId, userId: interaction.user.id });
    if (!order || order.status !== 'payment_received') {
      return interaction.reply({ content: '❌ الطلب غير صالح.', ephemeral: true });
    }

    // ── Validate ad content ──────────────────
    const violations = this._validateAdContent(adText);
    if (violations.length) {
      return interaction.reply({
        content: `❌ **الإعلان يحتوي على مخالفات:**\n${violations.map(v => `• ${v}`).join('\n')}\n\nأعد كتابة الإعلان.`,
        ephemeral: true,
      });
    }

    // ── Publish the ad ───────────────────────
    await interaction.deferReply({ ephemeral: true });

    const settings = await Settings.findOne({ guildId: interaction.guild.id });
    if (!settings?.channels?.ads) {
      return interaction.editReply({ content: '❌ لم يتم تحديد روم الإعلانات. تواصل مع الإدارة.' });
    }

    const adsChannel = interaction.guild.channels.cache.get(settings.channels.ads);
    if (!adsChannel) {
      return interaction.editReply({ content: '❌ روم الإعلانات غير موجود.' });
    }

    const adTypeDef = adTypes.find(t => t.value === order.adType);
    const mention = adTypeDef?.mention ? `${adTypeDef.mention}\n` : '';

    const finalAdContent = `${mention}${adText}`;

    await adsChannel.send({ content: finalAdContent });

    // ── Update order ─────────────────────────
    order.status = 'completed';
    order.adContent = adText;
    await order.save();

    await Statistics.increment(interaction.guild.id, {
      completedOrders: 1,
      [`adsByType.${order.adType}`]: 1,
    });

    await Users.findOneAndUpdate(
      { guildId: interaction.guild.id, userId: interaction.user.id },
      { $inc: { completedOrders: 1 } }
    );

    // Mark coupon as used
    if (order.couponCode) {
      const coupon = await CouponsSystem.getByCode(interaction.guild.id, order.couponCode);
      if (coupon) {
        await CouponsSystem.markUsed(coupon._id, interaction.user.id);
        await Statistics.increment(interaction.guild.id, {
          couponsUsed: 1,
          totalDiscountGiven: order.discount,
        });
      }
    }

    await this.logs.order(
      interaction.guild.id,
      `إعلان منشور بنجاح: ${order.orderId}`,
      interaction.user.id,
      { orderId: order.orderId, adType: order.adType, channel: adsChannel.name }
    );

    await this._notifyAdmins(interaction.guild, {
      member: interaction.member,
      adType: adTypeDef?.label || order.adType,
      price: order.originalPrice,
      discount: order.discount,
      finalPrice: order.finalPrice,
      orderId: order.orderId,
      status: '✅ مكتمل — الإعلان منشور',
    });

    return interaction.editReply({
      content: `✅ **تم نشر إعلانك بنجاح في ${adsChannel}!**\nرقم الطلب: \`${order.orderId}\``,
    });
  }

  // ──────────────────────────────────────────
  //   5. Handle Order Cancellation
  // ──────────────────────────────────────────

  async handleCancelOrder(interaction) {
    const orderId = interaction.customId.split(':')[1];

    const order = await Orders.findOne({ orderId, userId: interaction.user.id });
    if (!order) return interaction.reply({ content: '❌ الطلب غير موجود.', ephemeral: true });

    if (['completed', 'failed', 'cancelled'].includes(order.status)) {
      return interaction.reply({ content: '❌ لا يمكن إلغاء هذا الطلب.', ephemeral: true });
    }

    order.status = 'cancelled';
    await order.save();

    return interaction.reply({
      content: `✅ تم إلغاء الطلب \`${orderId}\` بنجاح.`,
      ephemeral: true,
    });
  }

  // ──────────────────────────────────────────
  //   Helpers
  // ──────────────────────────────────────────

  /**
   * Validate ad text for forbidden content.
   * @param {string} text
   * @returns {string[]} - List of violation messages
   */
  _validateAdContent(text) {
    const violations = [];
    if (/@everyone/gi.test(text)) violations.push('يحتوي على @everyone');
    if (/@here/gi.test(text)) violations.push('يحتوي على @here');
    if (/<@[!&]?\d+>/g.test(text)) violations.push('يحتوي على منشن عضو أو رتبة');
    if (/https?:\/\/[^\s]+/gi.test(text)) violations.push('يحتوي على رابط خارجي');

    // Spam check: repeated chars > 10 times
    if (/(.)\1{9,}/g.test(text)) violations.push('يحتوي على تكرار مفرط (سبام)');

    return violations;
  }

  /**
   * Send admin notification to the notify channel.
   */
  async _notifyAdmins(guild, data) {
    try {
      const settings = await Settings.findOne({ guildId: guild.id });
      if (!settings?.channels?.adminNotify) return;

      const channel = guild.channels.cache.get(settings.channels.adminNotify);
      if (!channel) return;

      const { adminNotification } = require('../../utils/embeds');
      const embed = adminNotification(data);
      await channel.send({ embeds: [embed] });
    } catch (err) {
      logger.error('_notifyAdmins error:', err.message);
    }
  }
}

module.exports = AdsSystem;
