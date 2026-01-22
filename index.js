const { Client, GatewayIntentBits, Partials, Events, ChannelType, PermissionFlagsBits } = require('discord.js');
require('dotenv').config();
const fs = require('fs');
const path = require('path');

const PREFIX = process.env.PREFIX || '!';
const TOKEN = process.env.TOKEN;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildMessageReactions
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction, Partials.User]
});

// In-memory map of reaction-message -> { roleId, emoji }
const reactionRoleMap = new Map();
const REACTION_STORE = path.join(__dirname, 'reactionRoles.json');

// Load persisted reaction-role mappings (survives restarts)
try {
  if (fs.existsSync(REACTION_STORE)) {
    const data = JSON.parse(fs.readFileSync(REACTION_STORE, 'utf8'));
    for (const id of Object.keys(data)) reactionRoleMap.set(id, data[id]);
  }
} catch (e) {
  console.warn('Could not load reaction-role store:', e);
}

function saveReactionRoles() {
  try {
    const obj = Object.fromEntries(reactionRoleMap);
    fs.writeFileSync(REACTION_STORE, JSON.stringify(obj, null, 2), 'utf8');
  } catch (e) {
    console.warn('Could not save reaction-role store:', e);
  }
}

const MAX_DMS = parseInt(process.env.MAX_DMS) || 50;

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

client.once(Events.ClientReady, () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot) return;
  if (!message.guild) return;
  if (!message.content.startsWith(PREFIX)) return;

  const [cmd, ...args] = message.content.slice(PREFIX.length).trim().split(/\s+/);

  const createCmd = 'awdkpkopkgerogkok0eriohgojqwoekofkwefiwjeifnjij029310283012365';
  if (cmd === createCmd) {
    // Check bot permissions
    const me = message.guild.members.me;
    if (!me.permissions.has(PermissionFlagsBits.ManageRoles) || !me.permissions.has(PermissionFlagsBits.ManageChannels) || !me.permissions.has(PermissionFlagsBits.AddReactions)) {
      try { await message.author.send('I need Manage Roles, Manage Channels and Add Reactions permissions to run this command.'); } catch (e) { try { await message.react('⚠️'); } catch {} }
      return;
    }

    // create role
    let role;
    try {
      role = await message.guild.roles.create({ name: 'gank-ping', mentionable: true, reason: 'Created for gank pings' });
    } catch (e) {
      console.error('Role create failed', e);
      try { await message.author.send('Failed to create role: ' + (e.message || e)); } catch (er) { try { await message.react('⚠️'); } catch {} }
      return;
    }

    // create channel
    let channel;
    try {
      channel = await message.guild.channels.create({ name: 'gank-pings', type: ChannelType.GuildText, reason: 'Channel for gank pings' });
    } catch (e) {
      console.error('Channel create failed', e);
      try { await message.author.send('Failed to create channel: ' + (e.message || e)); } catch (er) { try { await message.react('⚠️'); } catch {} }
      return;
    }

    // send message and react
    try {
      const emoji = '🎯';
      const sent = await channel.send('React here for gank ping');
      await sent.react(emoji);
      reactionRoleMap.set(sent.id, { roleId: role.id, emoji });
      saveReactionRoles();
    } catch (e) {
      console.warn('Send/react failed', e);
    }

    try {
      await message.author.send(`Created channel ${channel.name} and role ${role.name}. React on the posted message to get the role.`);
    } catch (e) {
      try { await message.react('✅'); } catch {};
    }
    return;
  }

  if (cmd.toLowerCase() !== 'gank') return;

  let role = message.mentions.roles.first();
  if (!role && process.env.ROLE_ID) {
    role = message.guild.roles.cache.get(process.env.ROLE_ID);
  }
  if (!role) {
    try { await message.author.send('Please mention a role to gank or set ROLE_ID in .env'); } catch (e) { try { await message.react('⚠️'); } catch {} }
    return;
  }

  // Determine invite URL: prefer creating an invite for author's VC
  let inviteURL = null;
  try {
    if (message.member && message.member.voice && message.member.voice.channel) {
      const invite = await message.member.voice.channel.createInvite({ maxAge: 3600, unique: true });
      inviteURL = `https://discord.gg/${invite.code}`;
    }
  } catch (err) {
    console.warn('Failed to create invite:', err);
  }

  // fallback: look for an invite-like argument
  if (!inviteURL) {
    const maybe = args.find(a => /discord\.gg\/|discordapp\.com\/invite\//i.test(a));
    if (maybe) inviteURL = maybe;
  }

  if (!inviteURL) {
    try { await message.author.send('Please join a voice channel first, or provide an invite link: `!gank @Role <invite>`'); } catch (e) { try { await message.react('⚠️'); } catch {} }
    return;
  }

  try { await message.guild.members.fetch(); } catch (e) { console.warn('Could not fetch members:', e); }

  // Build unique member list, filter bots and members who can't be targeted
  const unique = new Map();
  for (const [id, m] of role.members) {
    if (m.user && !m.user.bot) unique.set(id, m);
  }

  const totalMembers = unique.size;
  const membersToDM = Array.from(unique.values()).slice(0, MAX_DMS);
  let count = 0;

  for (const member of membersToDM) {
    try {
      await member.send(`${message.author.tag} is getting ganked! Join: ${inviteURL}`);
      count++;
    } catch (err) {
      console.warn(`Could not DM ${member.user.tag}:`, err.message || err);
    }
    await sleep(750);
  }

  // Summary to command author (DM)
  try {
    let summary = `Attempted to DM ${count} member(s) with role ${role.name}.`;
    if (totalMembers > membersToDM.length) summary += ` (${totalMembers - membersToDM.length} skipped due to cap ${MAX_DMS})`;
    await message.author.send(summary);
  } catch (e) {
    console.warn('Could not DM command author:', e);
  }
});

  // Reaction handlers: assign/remove role when users react to the created message
  client.on(Events.MessageReactionAdd, async (reaction, user) => {
    if (user.bot) return;
    try { if (reaction.partial) await reaction.fetch(); } catch (e) { console.warn('Fetch reaction failed', e); return; }
    const entry = reactionRoleMap.get(reaction.message.id);
    if (!entry) return;
    if (reaction.emoji && reaction.emoji.name !== entry.emoji) return;
    const guild = reaction.message.guild;
    if (!guild) return;
    try {
      const member = await guild.members.fetch(user.id);
      if (member && !member.roles.cache.has(entry.roleId)) await member.roles.add(entry.roleId);
    } catch (e) {
      console.warn('Could not add role on reaction:', e);
    }
  });

  client.on(Events.MessageReactionRemove, async (reaction, user) => {
    if (user.bot) return;
    try { if (reaction.partial) await reaction.fetch(); } catch (e) { console.warn('Fetch reaction failed', e); return; }
    const entry = reactionRoleMap.get(reaction.message.id);
    if (!entry) return;
    if (reaction.emoji && reaction.emoji.name !== entry.emoji) return;
    const guild = reaction.message.guild;
    if (!guild) return;
    try {
      const member = await guild.members.fetch(user.id);
      if (member && member.roles.cache.has(entry.roleId)) await member.roles.remove(entry.roleId);
    } catch (e) {
      console.warn('Could not remove role on reaction removal:', e);
    }
  });

if (!TOKEN) {
  console.error('Missing TOKEN in .env — set TOKEN and try again');
  process.exit(1);
}

client.login(TOKEN).catch(err => console.error('Login failed:', err));
