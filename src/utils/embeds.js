// ==========================================
//   Embeds Utility
//   Reusable Discord embed builders
// ==========================================

const { EmbedBuilder } = require('discord.js');
const config = require('../config/config');

const Colors = config.colors;

/** Success embed */
const success = (title, description) =>
  new EmbedBuilder()
    .setColor(Colors.success)
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setTimestamp();

/** Error embed */
const error = (title, description) =>
  new EmbedBuilder()
    .setColor(Colors.error)
    .setTitle(`❌ ${title}`)
    .setDescription(description)
    .setTimestamp();

/** Warning embed */
const warning = (title, description) =>
  new EmbedBuilder()
    .setColor(Colors.warning)
    .setTitle(`⚠️ ${title}`)
    .setDescription(description)
    .setTimestamp();

/** Info embed */
const info = (title, description) =>
  new EmbedBuilder()
    .setColor(Colors.info)
    .setTitle(`ℹ️ ${title}`)
    .setDescription(description)
    .setTimestamp();

/** Primary/branded embed */
const primary = (title, description) =>
  new EmbedBuilder()
    .setColor(Colors.primary)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();

/** Admin notification embed for purchases */
const adminNotification = ({ member, adType, price, discount, finalPrice, orderId, status }) =>
  new EmbedBuilder()
    .setColor(Colors.primary)
    .setTitle('🔔 إشعار عملية شراء جديدة')
    .addFields(
      { name: '👤 العضو', value: `${member} (${member.user.tag})`, inline: true },
      { name: '📢 نوع الإعلان', value: adType, inline: true },
      { name: '💰 السعر الأصلي', value: `${price} C`, inline: true },
      { name: '🎟️ الخصم', value: discount ? `${discount} C` : 'لا يوجد', inline: true },
      { name: '✅ السعر النهائي', value: `${finalPrice} C`, inline: true },
      { name: '🔖 رقم العملية', value: `\`${orderId}\``, inline: true },
      { name: '📊 الحالة', value: status, inline: true },
    )
    .setTimestamp()
    .setFooter({ text: `رقم العملية: ${orderId}` });

module.exports = { success, error, warning, info, primary, adminNotification };
