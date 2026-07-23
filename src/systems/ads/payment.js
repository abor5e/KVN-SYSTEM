// ==========================================
//   Payment Verification Module
//   Monitors ProBot messages for transfers
// ==========================================

const Orders = require('../../database/models/Orders');
const Statistics = require('../../database/models/Statistics');
const Users = require('../../database/models/Users');
const config = require('../../config/config');
const logger = require('../../utils/logger');

/**
 * Process a ProBot transfer message.
 * Returns true if this message triggered a state change for an active order.
 *
 * @param {Message} message - The ProBot message
 * @param {Client} client
 * @param {LogsSystem} logsSystem
 * @returns {Promise<boolean>}
 */
async function processProBotMessage(message, client, logsSystem) {
  const content = message.content + (message.embeds?.[0]?.description || '') + (message.embeds?.[0]?.title || '');

  // ── Detect if it's a transfer message ─────
  const isTransfer = config.probot.transferKeywords.some(kw =>
    content.toLowerCase().includes(kw.toLowerCase())
  );

  const isFailed = config.probot.failKeywords.some(kw =>
    content.toLowerCase().includes(kw.toLowerCase())
  );

  if (!isTransfer && !isFailed) return false;

  // ── Extract transferred amount ─────────────
  const amountMatch = content.match(config.probot.amountRegex);
  const transferredAmount = amountMatch ? parseFloat(amountMatch[1]) : 0;

  // ── Extract mentioned user (the payer) ─────
  const mentionedUserId = message.mentions?.users?.first()?.id
    || extractUserIdFromContent(content);

  if (!mentionedUserId) return false;

  // ── Find active pending order for this user ─
  const order = await Orders.findOne({
    guildId: message.guild.id,
    userId: mentionedUserId,
    status: { $in: ['pending_payment', 'partial_payment'] },
    expiresAt: { $gt: new Date() },
  });

  if (!order) return false;

  // ── Anti-duplicate: skip already processed messages ──
  if (order.processedMessageIds.includes(message.id)) return false;

  // Mark this message as processed
  order.processedMessageIds.push(message.id);

  const guild = client.guilds.cache.get(message.guild.id);
  const member = guild?.members.cache.get(mentionedUserId)
    || await guild?.members.fetch(mentionedUserId).catch(() => null);

  // ── Handle failed payment ─────────────────
  if (isFailed) {
    order.status = 'failed';
    await order.save();

    await logsSystem.payment(
      message.guild.id,
      `فشل التحويل للطلب ${order.orderId}`,
      mentionedUserId,
      { orderId: order.orderId, reason: 'رصيد غير كافٍ' }
    );

    await notifyUser(client, mentionedUserId, guild, {
      content: `❌ **فشل التحويل!**\nيبدو أن رصيدك غير كافٍ لإتمام الطلب \`${order.orderId}\`.\nيمكنك المحاولة مجدداً أو التواصل مع الإدارة.`,
      ephemeral: false,
    });

    return true;
  }

  // ── Handle successful/partial transfer ─────
  if (transferredAmount <= 0) return false;

  order.amountPaid += transferredAmount;
  const remaining = order.finalPrice - order.amountPaid;

  await logsSystem.payment(
    message.guild.id,
    `تحويل ${transferredAmount} C للطلب ${order.orderId}`,
    mentionedUserId,
    { orderId: order.orderId, amount: transferredAmount, remaining: Math.max(0, remaining) }
  );

  if (remaining > 0) {
    // ── Partial payment ──────────────────────
    order.status = 'partial_payment';
    await order.save();

    await notifyUser(client, mentionedUserId, guild, {
      content: `⚠️ **تم استلام ${transferredAmount} C**\nالمبلغ المتبقي: **${remaining.toFixed(2)} C**\nيرجى إكمال التحويل لإتمام طلبك \`${order.orderId}\`.`,
    });

    return true;
  }

  // ── Full payment received ─────────────────
  order.status = 'payment_received';
  await order.save();

  await Statistics.increment(message.guild.id, {
    totalRevenue: order.finalPrice,
  });

  await Users.findOneAndUpdate(
    { guildId: message.guild.id, userId: mentionedUserId },
    { $inc: { totalSpent: order.finalPrice } },
    { upsert: true }
  );

  // ── Prompt user to write the ad ───────────
  await promptWriteAd(client, mentionedUserId, guild, order);

  return true;
}

/**
 * Send the "write your ad" prompt to the user via DM or mention in panel.
 */
async function promptWriteAd(client, userId, guild, order) {
  try {
    const Settings = require('../../database/models/Settings');
    const settings = await Settings.findOne({ guildId: guild.id });

    const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`write_ad:${order.orderId}`)
        .setLabel('✍️ كتابة الإعلان')
        .setStyle(ButtonStyle.Primary)
    );

    const adRules = [
      '> ❌ يُمنع كتابة `@everyone` أو `@here` (يضيفهم النظام تلقائياً)',
      '> ❌ يُمنع منشن أي عضو أو رتبة',
      '> ❌ يُمنع إضافة روابط خارجية',
      '> ❌ يُمنع المحتوى المخالف أو السبام',
      '> ✅ اكتب نص إعلانك فقط، والنظام سيضيف المنشن تلقائياً',
    ].join('\n');

    const content = [
      `✅ **تم استلام دفعتك بنجاح!** طلب \`${order.orderId}\``,
      '',
      '**قوانين الإعلانات — يرجى القراءة قبل الكتابة:**',
      adRules,
      '',
      'اضغط الزر أدناه لكتابة إعلانك:',
    ].join('\n');

    // Try to send DM first
    const user = await client.users.fetch(userId).catch(() => null);
    if (user) {
      await user.send({ content, components: [row] }).catch(() => {});
    }

    // Also notify in the panel channel if possible
    if (settings?.channels?.payment) {
      const channel = guild.channels.cache.get(settings.channels.payment);
      if (channel) {
        await channel.send({
          content: `<@${userId}> ✅ تم استلام دفعتك! تحقق من رسائلك الخاصة لكتابة الإعلان.`,
        }).catch(() => {});
      }
    }
  } catch (err) {
    logger.error('promptWriteAd error:', err.message);
  }
}

/**
 * Send a DM notification to a user.
 */
async function notifyUser(client, userId, guild, { content }) {
  try {
    const user = await client.users.fetch(userId).catch(() => null);
    if (user) await user.send({ content }).catch(() => {});
  } catch (err) {
    logger.error('notifyUser error:', err.message);
  }
}

/**
 * Try to extract a user ID from ProBot message content.
 */
function extractUserIdFromContent(content) {
  const match = content.match(/<@!?(\d+)>/) || content.match(/(\d{17,19})/);
  return match ? match[1] : null;
}

module.exports = { processProBotMessage };
