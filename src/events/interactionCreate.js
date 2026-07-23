// ==========================================
//   InteractionCreate Event
//   Routes all interactions: commands, buttons, modals, selects
// ==========================================

const { InteractionType } = require('discord.js');
const { isAdmin, denyAccess } = require('../utils/permissions');
const { model: Systems } = require('../database/models/Systems');
const logger = require('../utils/logger');

module.exports = {
  name: 'interactionCreate',
  once: false,

  async execute(interaction, client) {
    try {
      // ──────────────────────────────────────
      //   Slash Commands
      // ──────────────────────────────────────
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        // Check if command requires admin
        if (command.adminOnly && !(await isAdmin(interaction.member))) {
          return denyAccess(interaction);
        }

        // Check if related system is enabled (if command declares one)
        if (command.system) {
          const enabled = await Systems.isEnabled(interaction.guild.id, command.system);
          if (!enabled) {
            return interaction.reply({
              content: `❌ **نظام ${command.system} معطل حالياً.** تواصل مع الإدارة.`,
              ephemeral: true,
            });
          }
        }

        logger.cmd(`/${interaction.commandName} used by ${interaction.user.tag} in ${interaction.guild?.name}`);
        await client.systems.logs.adminCmd(
          interaction.guild?.id,
          `استخدام الأمر: /${interaction.commandName}`,
          interaction.user.id,
          { guild: interaction.guild?.name }
        );

        await command.execute(interaction, client);

        return;
      }

      // ──────────────────────────────────────
      //   Select Menus
      // ──────────────────────────────────────
      if (interaction.isStringSelectMenu()) {
        // Ad type selection
        if (interaction.customId === 'ad_type_select') {
          const adsEnabled = await Systems.isEnabled(interaction.guild.id, 'ads');
          if (!adsEnabled) {
            return interaction.reply({ content: '❌ نظام الإعلانات معطل حالياً.', ephemeral: true });
          }
          return client.systems.ads.handleTypeSelect(interaction);
        }
        return;
      }

      // ──────────────────────────────────────
      //   Buttons
      // ──────────────────────────────────────
      if (interaction.isButton()) {
        const [action, ...params] = interaction.customId.split(':');

        switch (action) {
          case 'write_ad':
            return client.systems.ads.handleWriteAdButton(interaction);

          case 'apply_coupon': {
            const couponsEnabled = await Systems.isEnabled(interaction.guild.id, 'coupons');
            if (!couponsEnabled) {
              return interaction.reply({ content: '❌ نظام الكوبونات معطل حالياً.', ephemeral: true });
            }
            return client.systems.ads.handleApplyCoupon(interaction);
          }

          case 'confirm_order':
            // Just acknowledge — payment is confirmed via ProBot monitoring
            return interaction.reply({
              content: '✅ **تم تأكيد طلبك!** انتظر استلام التحويل في قناة الدفع.\nسيتم إشعارك تلقائياً عند استلام المبلغ.',
              ephemeral: true,
            });

          case 'cancel_order':
            return client.systems.ads.handleCancelOrder(interaction);

          default:
            logger.warn(`Unknown button action: ${action}`);
        }
        return;
      }

      // ──────────────────────────────────────
      //   Modals
      // ──────────────────────────────────────
      if (interaction.type === InteractionType.ModalSubmit) {
        const [action] = interaction.customId.split(':');

        switch (action) {
          case 'coupon_modal':
            return client.systems.ads.handleCouponModal(interaction);

          case 'ad_content_modal':
            return client.systems.ads.handleAdContentModal(interaction);

          default:
            logger.warn(`Unknown modal: ${interaction.customId}`);
        }
        return;
      }

    } catch (err) {
      logger.error(`InteractionCreate error [${interaction.customId || interaction.commandName}]: ${err.message}`, err);

      // Log error to DB
      if (interaction.guild) {
        await client.systems.logs.error(
          interaction.guild.id,
          `خطأ في التفاعل: ${err.message}`,
          interaction.user?.id,
          { interaction: interaction.customId || interaction.commandName }
        ).catch(() => {});
      }

      // Reply with error if interaction hasn't been replied to
      const errorPayload = { content: '❌ حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مجدداً.', ephemeral: true };
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply(errorPayload).catch(() => {});
      } else if (interaction.deferred) {
        await interaction.editReply(errorPayload).catch(() => {});
      }
    }
  },
};
