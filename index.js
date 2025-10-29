import 'dotenv/config';
import { Client, GatewayIntentBits, Partials, ChannelType, EmbedBuilder } from 'discord.js';

const token = process.env.DISCORD_TOKEN;
const guildId = process.env.GUILD_ID;
let channelId = process.env.CHANNEL_ID || null;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

client.once('ready', async () => {
  console.log(`✅ Logged in as ${client.user.tag}`);

  const guild = await client.guilds.fetch(guildId);
  if (!guild) {
    console.error('❌ Guild not found. Check GUILD_ID in .env');
    return;
  }

  // اگر channelId خالی باشه، یه کانال جدید می‌سازه
  if (!channelId) {
    try {
      const created = await guild.channels.create({
        name: '🔴 آنلاین: ...',
        type: ChannelType.GuildVoice,
        reason: 'نمایش تعداد اعضای آنلاین'
      });
      channelId = created.id;
      console.log('📢 Channel created:', created.name);
    } catch (err) {
      console.error('❌ Error creating channel:', err);
      return;
    }
  }

  await updateOnlineCount(guild);
  console.log('Bot is ready!');
});

// تابع برای گرفتن اعضای آنلاین
async function getOnlineCount(guild) {
  await guild.members.fetch().catch(() => {});
  const members = guild.members.cache;
  const online = members.filter(m => !m.user.bot && m.presence && m.presence.status !== 'offline');
  return { count: online.size, list: online.map(m => m.user.tag) };
}

// تابع برای آپدیت نام کانال
async function updateOnlineCount(guild) {
  try {
    const ch = await guild.channels.fetch(channelId);
    const { count } = await getOnlineCount(guild);
    const newName = `🔴 آنلاین: ${count}`;
    if (ch && ch.name !== newName) {
      await ch.setName(newName);
      console.log(`📊 Updated channel name to ${newName}`);
    }
  } catch (err) {
    console.error('❌ Error updating count:', err);
  }
}

// هر بار کسی وضعیتش تغییر کنه، آپدیت می‌کنه
client.on('presenceUpdate', async (oldPresence, newPresence) => {
  const guild = newPresence.guild ?? oldPresence?.guild;
  if (!guild || guild.id !== guildId) return;
  await updateOnlineCount(guild);
});

// اگر کسی وارد یا خارج سرور شد، آپدیت کن
client.on('guildMemberAdd', async member => {
  if (member.guild.id !== guildId) return;
  await updateOnlineCount(member.guild);
});
client.on('guildMemberRemove', async member => {
  if (member.guild.id !== guildId) return;
  await updateOnlineCount(member.guild);
});

client.login(token);
