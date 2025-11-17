/* eslint-disable node/no-process-exit */
import fs from "node:fs";
import readline from "node:readline";
import chalk from "chalk";
import { Client, EmbedBuilder, IntentsBitField, MessageFlags, Events, PermissionFlagsBits, Message, GuildMember } from "discord.js";
import dotenv from "dotenv";
import fetch from "node-fetch";
import ora from "ora";
import prompts from "prompts";
import { config, loadConfig, saveConfig, isAdmin } from "./src/config.js";
import { initializeGemini, handleGenerateImage, handleSolvePython, handleSolveJavaScript, handleAnalyzeCodeImage } from "./src/aiCommands.js";
import { handleMute, handleUnmute } from "./src/moderation.js";
import { handleQuickSetup } from "./src/serverSetup.js";
import { handleRulesView, handleRulesAdd, handleRulesRemove, handleRulesSet } from "./src/rules.js";
import { handleRoll, handle8Ball, handleCoinFlip, handlePoll, handleRandomTeam, handleAvatar } from "./src/funCommands.js";
import { setupBotStatus, handleCreateCoolRoles, handleGiveRole, handleRemoveRole, handleGlitchText, handleMeme } from "./src/coolFeatures.js";
import { startMuteChecker } from "./src/muteChecker.js";

dotenv.config();
loadConfig();

console.clear();
console.log(chalk.bold.cyan("╔═══════════════════════════════════════════════════╗"));
console.log(chalk.bold.green("║    🤖  MARCEL BOT - Discord AI Bot  ⚡           ║"));
console.log(chalk.bold.cyan("╚═══════════════════════════════════════════════════╝"));
console.log(chalk.bold.magenta("  ⚡ Powered by") + chalk.bold.yellow(" FREE ") + chalk.bold.magenta("Gemini AI!"));
console.log(chalk.bold(chalk.red("  🔒 Keep your bot token & password secret!\n")));

export async function checkToken(value: string): Promise<boolean> {
 if (!value) return false;
 const res = await fetch("https://discord.com/api/v10/users/@me", {
  method: "GET",
  headers: {
   Authorization: `Bot ${value.toString()}`,
  },
 });
 return res.status !== 200 ? false : true;
}

function saveSettingsToEnv(token: string) {
 const envContent = `DISCORD_TOKEN=${token}`;
 fs.writeFileSync(".env", envContent);
 console.log(chalk.bold.green("✔ Discord token saved to .env file!"));
 console.log(chalk.bold.yellow("💡 Tip: For better security, add DISCORD_TOKEN to Replit Secrets instead!"));
}

let tokenPrompt;

if (process.env.DISCORD_TOKEN) {
 const useSaved = await prompts({
  type: "confirm",
  name: "value",
  message: "Use saved Discord token?",
  initial: true,
 });

 if (useSaved.value) {
  tokenPrompt = { token: process.env.DISCORD_TOKEN };
  console.log(chalk.bold.green("✔ Using saved Discord token from .env file!"));
  const valid = await checkToken(tokenPrompt.token);
  if (!valid) {
   console.log(chalk.bold.red("✖ Invalid Discord Bot token in .env file!"));
   process.exit(0);
  }
 }
}

if (!tokenPrompt) {
 tokenPrompt = await prompts({
  type: "password",
  name: "token",
  message: "Enter your Discord Bot token (Ctrl + Shift + V to paste):",
  validate: async (value: string) => {
   const valid = await checkToken(value);
   return valid ? true : "Invalid Discord Bot token!";
  },
 });

 const valid = await checkToken(tokenPrompt.token);
 if (!valid) {
  console.log(chalk.bold.red("✖ Invalid Discord Bot token!"));
  process.exit(0);
 }

 const remember = await prompts({
  type: "confirm",
  name: "value",
  message: "Remember settings for next time?",
  initial: true,
 });

 if (remember.value) {
  saveSettingsToEnv(tokenPrompt.token);
 }
}

let botPassword: string | null = null;

if (process.env.BOT_ADMIN_PASSWORD) {
  const checkPassword = await prompts({
    type: 'password',
    name: 'password',
    message: chalk.bold.cyan('🔐 Enter bot admin password:'),
  });
  
  if (checkPassword.password === process.env.BOT_ADMIN_PASSWORD) {
    console.log(chalk.bold.green('✔ Password correct! You have admin access.'));
    botPassword = checkPassword.password;
  } else {
    console.log(chalk.bold.red('✖ Wrong password! Starting in read-only mode.'));
  }
} else {
  console.log(chalk.bold.yellow('⚠ No admin password set. Anyone can use console commands!'));
  console.log(chalk.bold.cyan('💡 Add BOT_ADMIN_PASSWORD to Replit Secrets for security.'));
}

initializeGemini(process.env.GEMINI_API_KEY);

console.log();

const spinner = ora(chalk.bold("Starting Discord Bot...")).start();
const client = new Client({
 intents: [IntentsBitField.Flags.Guilds, IntentsBitField.Flags.GuildMembers, IntentsBitField.Flags.GuildMessages, IntentsBitField.Flags.MessageContent],
});

try {
 client.login(tokenPrompt.token);
} catch (_e) {
 spinner.fail(chalk.bold("Error while logging in to Discord!"));
 process.exit(0);
}

const slashSpinner = ora(chalk.bold("Registering commands..."));
client.on("ready", async (client) => {
 spinner.succeed(chalk.bold(`Logged in as ${chalk.cyan.underline(client.user.tag)}!`));
 console.log(
  chalk.bold.green("✔") +
   chalk.bold(
    " Bot invite link: " +
     chalk.cyan.italic.underline(`https://discord.com/api/oauth2/authorize?client_id=${client.user.id}&scope=applications.commands%20bot&permissions=8\n`)
   )
 );
 
 await client.application?.commands.set([
  {
   name: "generate-image",
   description: "Generate an image using AI (DALL-E)",
   options: [
    {
     name: "prompt",
     description: "Describe the image you want to generate",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "solve-python",
   description: "Get Python code solution using AI",
   options: [
    {
     name: "problem",
     description: "Describe the Python problem you want to solve",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "solve-javascript",
   description: "Get JavaScript code solution using AI",
   options: [
    {
     name: "problem",
     description: "Describe the JavaScript problem you want to solve",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "analyze-code-image",
   description: "Analyze a code image and get solutions",
   options: [
    {
     name: "image",
     description: "Upload an image of code",
     type: 11,
     required: true,
    },
    {
     name: "language",
     description: "Programming language in the image",
     type: 3,
     required: true,
     choices: [
      { name: "Python", value: "Python" },
      { name: "JavaScript", value: "JavaScript" },
      { name: "TypeScript", value: "TypeScript" },
      { name: "Java", value: "Java" },
      { name: "C++", value: "C++" },
      { name: "Other", value: "Other" },
     ],
    },
   ],
  },
  {
   name: "mute",
   description: "[ADMIN] Mute a user in the server",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to mute",
     type: 6,
     required: true,
    },
    {
     name: "duration",
     description: "Mute duration (e.g., 10m, 1h, 1d). Leave empty for permanent",
     type: 3,
     required: false,
    },
    {
     name: "reason",
     description: "Reason for muting",
     type: 3,
     required: false,
    },
   ],
  },
  {
   name: "unmute",
   description: "[ADMIN] Unmute a user in the server",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to unmute",
     type: 6,
     required: true,
    },
   ],
  },
  {
   name: "ban",
   description: "[ADMIN] Ban a user from the server",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to ban",
     type: 6,
     required: true,
    },
    {
     name: "reason",
     description: "Reason for the ban",
     type: 3,
     required: false,
    },
   ],
  },
  {
   name: "kick",
   description: "[ADMIN] Kick a user from the server",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to kick",
     type: 6,
     required: true,
    },
    {
     name: "reason",
     description: "Reason for the kick",
     type: 3,
     required: false,
    },
   ],
  },
  {
   name: "unban",
   description: "[ADMIN] Unban a user from the server",
   dmPermission: false,
   options: [
    {
     name: "userid",
     description: "The ID of the user to unban",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "purge",
   description: "[ADMIN] Delete multiple messages from a channel",
   dmPermission: false,
   options: [
    {
     name: "amount",
     description: "Number of messages to delete (1-100)",
     type: 4,
     required: true,
    },
   ],
  },
  {
   name: "quicksetup",
   description: "[ADMIN] Auto-create essential channels for your server",
   dmPermission: false,
  },
  {
   name: "rules",
   description: "View server rules (ServerGuardian)",
   dmPermission: false,
  },
  {
   name: "rules-add",
   description: "[ADMIN] Add a new server rule",
   dmPermission: false,
   options: [
    {
     name: "rule",
     description: "The rule to add",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "rules-remove",
   description: "[ADMIN] Remove a server rule",
   dmPermission: false,
   options: [
    {
     name: "number",
     description: "Rule number to remove",
     type: 4,
     required: true,
    },
   ],
  },
  {
   name: "rules-set",
   description: "[ADMIN] Set all server rules at once (separate with |)",
   dmPermission: false,
   options: [
    {
     name: "rules",
     description: "Rules separated by | (e.g., Be respectful|No spam|Have fun)",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "roll",
   description: "Roll dice",
   options: [
    {
     name: "sides",
     description: "Number of sides on the dice (default: 6)",
     type: 4,
     required: false,
    },
    {
     name: "amount",
     description: "Number of dice to roll (default: 1)",
     type: 4,
     required: false,
    },
   ],
  },
  {
   name: "8ball",
   description: "Ask the magic 8-ball a question",
   options: [
    {
     name: "question",
     description: "Your question",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "coinflip",
   description: "Flip a coin",
  },
  {
   name: "poll",
   description: "Create a poll with reactions",
   options: [
    {
     name: "question",
     description: "Poll question",
     type: 3,
     required: true,
    },
    {
     name: "option1",
     description: "First option",
     type: 3,
     required: true,
    },
    {
     name: "option2",
     description: "Second option",
     type: 3,
     required: true,
    },
    {
     name: "option3",
     description: "Third option (optional)",
     type: 3,
     required: false,
    },
    {
     name: "option4",
     description: "Fourth option (optional)",
     type: 3,
     required: false,
    },
   ],
  },
  {
   name: "randomteam",
   description: "Create random teams from a list of members",
   options: [
    {
     name: "members",
     description: "Comma-separated list of members (e.g., Alice, Bob, Charlie)",
     type: 3,
     required: true,
    },
    {
     name: "teams",
     description: "Number of teams (default: 2)",
     type: 4,
     required: false,
    },
   ],
  },
  {
   name: "serverinfo",
   description: "Get information about the server",
   dmPermission: false,
  },
  {
   name: "userinfo",
   description: "Get information about a user",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to get info about",
     type: 6,
     required: false,
    },
   ],
  },
  {
   name: "avatar",
   description: "Display a user's avatar",
   options: [
    {
     name: "user",
     description: "The user whose avatar to display",
     type: 6,
     required: false,
    },
   ],
  },
  {
   name: "create-cool-roles",
   description: "[ADMIN] Create awesome roles with cool designs and glitch text",
   dmPermission: false,
  },
  {
   name: "give-role",
   description: "[ADMIN] Give a role to a user",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to give the role to",
     type: 6,
     required: true,
    },
    {
     name: "role",
     description: "The role to give",
     type: 8,
     required: true,
    },
   ],
  },
  {
   name: "remove-role",
   description: "[ADMIN] Remove a role from a user",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to remove the role from",
     type: 6,
     required: true,
    },
    {
     name: "role",
     description: "The role to remove",
     type: 8,
     required: true,
    },
   ],
  },
  {
   name: "glitch",
   description: "Generate cool glitch/zalgo text",
   options: [
    {
     name: "text",
     description: "The text to glitch",
     type: 3,
     required: true,
    },
    {
     name: "style",
     description: "Glitch style",
     type: 3,
     required: false,
     choices: [
      { name: "Zalgo (Chaotic)", value: "zalgo" },
      { name: "Glitch (Subtle)", value: "glitch" },
     ],
    },
   ],
  },
  {
   name: "meme",
   description: "Get a random meme from Reddit",
  },
  {
   name: "op",
   description: "[BOT OWNER] Give bot admin permissions to a user",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to make a bot admin",
     type: 6,
     required: true,
    },
   ],
  },
  {
   name: "deop",
   description: "[BOT OWNER] Remove bot admin permissions from a user",
   dmPermission: false,
   options: [
    {
     name: "user",
     description: "The user to remove bot admin from",
     type: 6,
     required: true,
    },
   ],
  },
  {
   name: "list-admins",
   description: "[BOT OWNER] List all bot admins",
   dmPermission: false,
  },
  {
   name: "dm",
   description: "[BOT ADMIN] Send a DM to a user",
   options: [
    {
     name: "user",
     description: "The user to DM",
     type: 6,
     required: true,
    },
    {
     name: "message",
     description: "The message to send",
     type: 3,
     required: true,
    },
   ],
  },
  {
   name: "broadcast",
   description: "[BOT ADMIN] Broadcast a message to a channel",
   dmPermission: false,
   options: [
    {
     name: "channel",
     description: "The channel to broadcast to",
     type: 7,
     required: true,
    },
    {
     name: "message",
     description: "The message to broadcast",
     type: 3,
     required: true,
    },
   ],
  },
 ]);
 
 setupBotStatus(client);
 startMuteChecker(client);
 slashSpinner.text = chalk.bold("Commands registered successfully!\n");
 slashSpinner.start();
});

client.on(Events.InteractionCreate, async (interaction) => {
 try {
  if (!interaction.isCommand()) return;
  if (!interaction.isChatInputCommand()) return;
  
  const member = interaction.member as GuildMember | null;
  const isOwner = interaction.guild?.ownerId === interaction.user.id;
  const isBotAdmin = isAdmin(interaction.user.id, interaction.guild?.ownerId || '');
  
  if (interaction.commandName === "generate-image") {
   await handleGenerateImage(interaction);
  }
  else if (interaction.commandName === "solve-python") {
   await handleSolvePython(interaction);
  }
  else if (interaction.commandName === "solve-javascript") {
   await handleSolveJavaScript(interaction);
  }
  else if (interaction.commandName === "analyze-code-image") {
   await handleAnalyzeCodeImage(interaction);
  }
  else if (interaction.commandName === "mute") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    await interaction.reply({ content: "❌ You don't have permission to use this command!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleMute(interaction);
  }
  else if (interaction.commandName === "unmute") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
    await interaction.reply({ content: "❌ You don't have permission to use this command!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleUnmute(interaction);
  }
  else if (interaction.commandName === "ban") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await interaction.reply({ content: "❌ You don't have permission to ban members!", flags: MessageFlags.Ephemeral });
    return;
   }

   const user = interaction.options.getUser("user", true);
   const reason = (interaction.options.getString("reason")) || "No reason provided";

   try {
    await interaction.guild!.members.ban(user, { reason });
    console.log(chalk.bold.green(`✔ Banned ${user.tag} - Reason: ${reason}`));
    await interaction.reply({ content: `✅ Successfully banned ${user.tag}!\nReason: ${reason}`, flags: MessageFlags.Ephemeral });
   } catch (error) {
    console.log(chalk.bold.red(`✖ Failed to ban ${user.tag}`));
    await interaction.reply({ content: `❌ Failed to ban ${user.tag}.`, flags: MessageFlags.Ephemeral });
   }
  }
  else if (interaction.commandName === "kick") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.KickMembers)) {
    await interaction.reply({ content: "❌ You don't have permission to kick members!", flags: MessageFlags.Ephemeral });
    return;
   }

   const user = interaction.options.getUser("user", true);
   const targetMember = interaction.options.getMember("user") as GuildMember;
   const reason = (interaction.options.getString("reason")) || "No reason provided";

   if (!targetMember) {
    await interaction.reply({ content: "User not found!", flags: MessageFlags.Ephemeral });
    return;
   }

   try {
    await targetMember.kick(reason);
    console.log(chalk.bold.green(`✔ Kicked ${user.tag} - Reason: ${reason}`));
    await interaction.reply({ content: `✅ Successfully kicked ${user.tag}!\nReason: ${reason}`, flags: MessageFlags.Ephemeral });
   } catch (error) {
    console.log(chalk.bold.red(`✖ Failed to kick ${user.tag}`));
    await interaction.reply({ content: `❌ Failed to kick ${user.tag}.`, flags: MessageFlags.Ephemeral });
   }
  }
  else if (interaction.commandName === "unban") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.BanMembers)) {
    await interaction.reply({ content: "❌ You don't have permission to unban members!", flags: MessageFlags.Ephemeral });
    return;
   }

   const userId = interaction.options.getString("userid", true);

   try {
    await interaction.guild!.members.unban(userId);
    console.log(chalk.bold.green(`✔ Unbanned user ID: ${userId}`));
    await interaction.reply({ content: `✅ Successfully unbanned user ID: ${userId}!`, flags: MessageFlags.Ephemeral });
   } catch (error) {
    console.log(chalk.bold.red(`✖ Failed to unban user ID: ${userId}`));
    await interaction.reply({ content: `❌ Failed to unban.`, flags: MessageFlags.Ephemeral });
   }
  }
  else if (interaction.commandName === "purge") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({ content: "❌ You don't have permission to delete messages!", flags: MessageFlags.Ephemeral });
    return;
   }

   const amount = interaction.options.getInteger("amount", true);

   if (amount < 1 || amount > 100) {
    await interaction.reply({ content: "Please provide a number between 1 and 100!", flags: MessageFlags.Ephemeral });
    return;
   }

   try {
    const channel = interaction.channel as any;
    const messages = await channel.bulkDelete(amount, true);
    console.log(chalk.bold.green(`✔ Purged ${messages.size} messages`));
    await interaction.reply({ content: `✅ Deleted ${messages.size} messages!`, flags: MessageFlags.Ephemeral });
   } catch (error) {
    console.log(chalk.bold.red(`✖ Failed to purge messages`));
    await interaction.reply({ content: `❌ Failed to delete messages.`, flags: MessageFlags.Ephemeral });
   }
  }
  else if (interaction.commandName === "quicksetup") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({ content: "❌ You don't have permission to set up the server!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleQuickSetup(interaction);
  }
  else if (interaction.commandName === "rules") {
   await handleRulesView(interaction);
  }
  else if (interaction.commandName === "rules-add") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: "❌ You don't have permission to manage rules!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleRulesAdd(interaction);
  }
  else if (interaction.commandName === "rules-remove") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: "❌ You don't have permission to manage rules!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleRulesRemove(interaction);
  }
  else if (interaction.commandName === "rules-set") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
    await interaction.reply({ content: "❌ You don't have permission to manage rules!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleRulesSet(interaction);
  }
  else if (interaction.commandName === "roll") {
   await handleRoll(interaction);
  }
  else if (interaction.commandName === "8ball") {
   await handle8Ball(interaction);
  }
  else if (interaction.commandName === "coinflip") {
   await handleCoinFlip(interaction);
  }
  else if (interaction.commandName === "poll") {
   await handlePoll(interaction);
  }
  else if (interaction.commandName === "randomteam") {
   await handleRandomTeam(interaction);
  }
  else if (interaction.commandName === "serverinfo") {
   if (!interaction.guild) {
    await interaction.reply({ content: "This command can only be used in a server!", flags: MessageFlags.Ephemeral });
    return;
   }

   const guild = interaction.guild;
   const embed = new EmbedBuilder()
    .setTitle(`${guild.name} Server Info`)
    .setThumbnail(guild.iconURL() || "")
    .setColor("#5865F2")
    .addFields(
     { name: "Server ID", value: guild.id, inline: true },
     { name: "Owner", value: `<@${guild.ownerId}>`, inline: true },
     { name: "Members", value: guild.memberCount.toString(), inline: true },
     { name: "Created", value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
     { name: "Channels", value: guild.channels.cache.size.toString(), inline: true },
     { name: "Roles", value: guild.roles.cache.size.toString(), inline: true }
    )
    .setFooter({ text: "Enhanced Discord Bot" })
    .setTimestamp();

   console.log(chalk.bold.green(`✔ Server info requested for ${guild.name}`));
   await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
  else if (interaction.commandName === "userinfo") {
   if (!interaction.guild) {
    await interaction.reply({ content: "This command can only be used in a server!", flags: MessageFlags.Ephemeral });
    return;
   }

   const targetUser = interaction.options.getUser("user") || interaction.user;
   const targetMember = interaction.options.getMember("user") as GuildMember || interaction.member as GuildMember;

   const embed = new EmbedBuilder()
    .setTitle(`${targetUser.tag} User Info`)
    .setThumbnail(targetUser.displayAvatarURL())
    .setColor("#5865F2")
    .addFields(
     { name: "User ID", value: targetUser.id, inline: true },
     { name: "Username", value: targetUser.tag, inline: true },
     { name: "Account Created", value: `<t:${Math.floor(targetUser.createdTimestamp / 1000)}:R>`, inline: true },
     { name: "Joined Server", value: targetMember.joinedAt ? `<t:${Math.floor(targetMember.joinedTimestamp! / 1000)}:R>` : "Unknown", inline: true },
     { name: "Roles", value: targetMember.roles?.cache?.size ? targetMember.roles.cache.size.toString() : "0", inline: true }
    )
    .setFooter({ text: "Enhanced Discord Bot" })
    .setTimestamp();

   console.log(chalk.bold.green(`✔ User info requested for ${targetUser.tag}`));
   await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
  else if (interaction.commandName === "avatar") {
   await handleAvatar(interaction);
  }
  else if (interaction.commandName === "create-cool-roles") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: "❌ You don't have permission to manage roles!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleCreateCoolRoles(interaction);
  }
  else if (interaction.commandName === "give-role") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: "❌ You don't have permission to manage roles!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleGiveRole(interaction);
  }
  else if (interaction.commandName === "remove-role") {
   if (!isOwner && !isBotAdmin && !member?.permissions.has(PermissionFlagsBits.ManageRoles)) {
    await interaction.reply({ content: "❌ You don't have permission to manage roles!", flags: MessageFlags.Ephemeral });
    return;
   }
   await handleRemoveRole(interaction);
  }
  else if (interaction.commandName === "glitch") {
   await handleGlitchText(interaction);
  }
  else if (interaction.commandName === "meme") {
   await handleMeme(interaction);
  }
 } catch (error) {
  console.log(chalk.bold.red(`✖ Error handling command: ${error}`));
 }
});

client.on(Events.GuildMemberAdd, async (member) => {
 const welcomeChannelId = config.welcomeChannels.get(member.guild.id);
 if (welcomeChannelId) {
  const channel = member.guild.channels.cache.get(welcomeChannelId);
  if (channel && channel.isTextBased()) {
   const rules = config.rules.get(member.guild.id) || [];
   
   const embed = new EmbedBuilder()
    .setTitle(`Welcome to ${member.guild.name}! 👋`)
    .setDescription(`Hey ${member.user}, welcome to the server!`)
    .setColor("#2ECC71")
    .setThumbnail(member.user.displayAvatarURL())
    .setTimestamp();

   if (rules.length > 0) {
    embed.addFields({
     name: "📜 Server Rules",
     value: rules.slice(0, 5).map((rule, i) => `**${i + 1}.** ${rule}`).join('\n')
    });
   }

   await channel.send({ embeds: [embed] });
   console.log(chalk.bold.cyan(`[WELCOME] Greeted ${member.user.tag} in ${member.guild.name}`));
  }
 }
});

client.on(Events.MessageCreate, (message: Message) => {
 if (message.author.bot) return;
 
 const serverName = message.guild ? message.guild.name : "DM";
 const channelName = message.channel && "name" in message.channel ? message.channel.name : "Unknown";
 
 console.log(
  chalk.bold.blue(`[${serverName}]`) +
   chalk.bold.gray(` #${channelName} `) +
   chalk.bold.magenta(`${message.author.tag}: `) +
   chalk.white(message.content)
 );
});

const rl = readline.createInterface({
 input: process.stdin,
 output: process.stdout,
});

client.on("ready", () => {
 setTimeout(() => {
  slashSpinner.stop();
  console.log(chalk.bold.cyan("\n╔═══════════════════════════════════════════════════╗"));
  console.log(chalk.bold.green("║  ✅ MARCEL BOT IS ONLINE AND READY! ⚡           ║"));
  console.log(chalk.bold.cyan("╚═══════════════════════════════════════════════════╝"));
  console.log(chalk.bold.green("\n💻 Console Commands:"));
  console.log(chalk.bold.yellow("  📋 help") + chalk.gray(" - Show this help message"));
  console.log(chalk.bold.yellow("  👑 op <username>") + chalk.gray(" - Give admin permissions"));
  console.log(chalk.bold.yellow("  ❌ deop <username>") + chalk.gray(" - Remove admin permissions"));
  console.log(chalk.bold.yellow("  📜 list-admins") + chalk.gray(" - Show all bot admins"));
  console.log(chalk.bold.yellow("  🔨 ban <userID> <guildID> <reason>") + chalk.gray(" - Ban a user"));
  console.log(chalk.bold.yellow("  👢 kick <userID> <guildID> <reason>") + chalk.gray(" - Kick a user"));
  console.log(chalk.bold.yellow("  🔓 unban <userID> <guildID>") + chalk.gray(" - Unban a user"));
  console.log(chalk.bold.yellow("  💬 dm <userID> <message>") + chalk.gray(" - DM a user"));
  console.log(chalk.bold.yellow("  📢 broadcast <channelID> <message>") + chalk.gray(" - Broadcast to channel"));
  console.log(chalk.bold.cyan("\n╔═══════════════════════════════════════════════════╗"));
  console.log(chalk.bold.magenta("║  🎮 Type commands above or use Discord! 🎮        ║"));
  console.log(chalk.bold.cyan("╚═══════════════════════════════════════════════════╝\n"));
  
  rl.on("line", async (input) => {
   const args = input.trim().split(" ");
   const command = args[0].toLowerCase();

   if (command === "op") {
    const username = args.slice(1).join(" ");
    if (!username) {
     console.log(chalk.bold.red("✖ Usage: op <username>"));
     return;
    }

    try {
     let userId: string | null = null;
     
     for (const guild of client.guilds.cache.values()) {
      const members = await guild.members.fetch();
      const member = members.find(m => m.user.tag.toLowerCase() === username.toLowerCase() || m.user.username.toLowerCase() === username.toLowerCase());
      if (member) {
       userId = member.user.id;
       break;
      }
     }

     if (!userId) {
      console.log(chalk.bold.red(`✖ User "${username}" not found in any server!`));
      return;
     }

     if (config.admins.includes(userId)) {
      console.log(chalk.bold.yellow(`⚠ User "${username}" is already an admin!`));
      return;
     }

     config.admins.push(userId);
     saveConfig();
     console.log(chalk.bold.green(`✔ Gave admin permissions to "${username}" (${userId})`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to op user: ${error}`));
    }
   }
   else if (command === "deop") {
    const username = args.slice(1).join(" ");
    if (!username) {
     console.log(chalk.bold.red("✖ Usage: deop <username>"));
     return;
    }

    try {
     let userId: string | null = null;
     
     for (const guild of client.guilds.cache.values()) {
      const members = await guild.members.fetch();
      const member = members.find(m => m.user.tag.toLowerCase() === username.toLowerCase() || m.user.username.toLowerCase() === username.toLowerCase());
      if (member) {
       userId = member.user.id;
       break;
      }
     }

     if (!userId) {
      console.log(chalk.bold.red(`✖ User "${username}" not found in any server!`));
      return;
     }

     const index = config.admins.indexOf(userId);
     if (index === -1) {
      console.log(chalk.bold.yellow(`⚠ User "${username}" is not an admin!`));
      return;
     }

     config.admins.splice(index, 1);
     saveConfig();
     console.log(chalk.bold.green(`✔ Removed admin permissions from "${username}" (${userId})`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to deop user: ${error}`));
    }
   }
   else if (command === "list-admins") {
    if (config.admins.length === 0) {
     console.log(chalk.bold.yellow("⚠ No bot admins configured yet!"));
     return;
    }

    console.log(chalk.bold.cyan("\n📋 Bot Admins:"));
    for (const adminId of config.admins) {
     try {
      const user = await client.users.fetch(adminId);
      console.log(chalk.bold(`  - ${user.tag} (${adminId})`));
     } catch {
      console.log(chalk.bold.gray(`  - Unknown User (${adminId})`));
     }
    }
    console.log();
   }
   else if (command === "ban") {
    const userId = args[1];
    const guildId = args[2];
    const reason = args.slice(3).join(" ") || "No reason provided";

    if (!userId || !guildId) {
     console.log(chalk.bold.red("✖ Usage: ban <userID> <guildID> <reason>"));
     return;
    }

    try {
     const guild = client.guilds.cache.get(guildId);
     if (!guild) {
      console.log(chalk.bold.red("✖ Guild not found!"));
      return;
     }

     const user = await client.users.fetch(userId);
     await guild.members.ban(userId, { reason });
     console.log(chalk.bold.green(`✔ Banned ${user.tag} from ${guild.name} - Reason: ${reason}`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to ban user: ${error}`));
    }
   }
   else if (command === "kick") {
    const userId = args[1];
    const guildId = args[2];
    const reason = args.slice(3).join(" ") || "No reason provided";

    if (!userId || !guildId) {
     console.log(chalk.bold.red("✖ Usage: kick <userID> <guildID> <reason>"));
     return;
    }

    try {
     const guild = client.guilds.cache.get(guildId);
     if (!guild) {
      console.log(chalk.bold.red("✖ Guild not found!"));
      return;
     }

     const member = await guild.members.fetch(userId);
     await member.kick(reason);
     console.log(chalk.bold.green(`✔ Kicked ${member.user.tag} from ${guild.name} - Reason: ${reason}`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to kick user: ${error}`));
    }
   }
   else if (command === "unban") {
    const userId = args[1];
    const guildId = args[2];

    if (!userId || !guildId) {
     console.log(chalk.bold.red("✖ Usage: unban <userID> <guildID>"));
     return;
    }

    try {
     const guild = client.guilds.cache.get(guildId);
     if (!guild) {
      console.log(chalk.bold.red("✖ Guild not found!"));
      return;
     }

     await guild.members.unban(userId);
     console.log(chalk.bold.green(`✔ Unbanned user ID ${userId} from ${guild.name}`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to unban user: ${error}`));
    }
   }
   else if (command === "dm") {
    const userId = args[1];
    const message = args.slice(2).join(" ");

    if (!userId || !message) {
     console.log(chalk.bold.red("✖ Usage: dm <userID> <message>"));
     return;
    }

    try {
     const user = await client.users.fetch(userId);
     await user.send(message);
     console.log(chalk.bold.green(`✔ Sent DM to ${user.tag}: ${message}`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to send DM: ${error}`));
    }
   }
   else if (command === "broadcast") {
    const channelId = args[1];
    const message = args.slice(2).join(" ");

    if (!channelId || !message) {
     console.log(chalk.bold.red("✖ Usage: broadcast <channelID> <message>"));
     return;
    }

    try {
     const channel = await client.channels.fetch(channelId) as any;
     const embed = new EmbedBuilder()
      .setTitle("📢 Announcement")
      .setDescription(message)
      .setColor("#5865F2")
      .setFooter({ text: "Broadcasted by Marcel (Console)" })
      .setTimestamp();
     await channel.send({ embeds: [embed] });
     console.log(chalk.bold.green(`✔ Broadcasted to #${channel.name}: ${message}`));
    } catch (error) {
     console.log(chalk.bold.red(`✖ Failed to broadcast: ${error}`));
    }
   }
   else if (command === "help") {
    console.log(chalk.bold.cyan("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"));
    console.log(chalk.bold.green("Console Commands:"));
    console.log(chalk.bold("  op <username> - Give admin permissions to a user"));
    console.log(chalk.bold("  deop <username> - Remove admin permissions from a user"));
    console.log(chalk.bold("  list-admins - List all bot admins"));
    console.log(chalk.bold("  ban <userID> <guildID> <reason> - Ban a user from a server"));
    console.log(chalk.bold("  kick <userID> <guildID> <reason> - Kick a user from a server"));
    console.log(chalk.bold("  unban <userID> <guildID> - Unban a user from a server"));
    console.log(chalk.bold("  dm <userID> <message> - Send a DM to a user"));
    console.log(chalk.bold("  broadcast <channelID> <message> - Broadcast to a channel"));
    console.log(chalk.bold("  help - Show this help message"));
    console.log(chalk.bold.cyan("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n"));
   }
   else if (command) {
    console.log(chalk.bold.red(`✖ Unknown command: ${command}`));
    console.log(chalk.bold("Type 'help' for available commands."));
   }
  });
 }, 2000);
});
