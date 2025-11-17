# Marcel's Discord Bot

## Overview
A comprehensive, all-in-one Discord bot combining AI capabilities, moderation tools, fun commands, server management, and full console administration. Built by Marcel with TypeScript and Discord.js v14.

## Purpose
- Provide free AI features powered by Gemini (code solving, image analysis)
- Advanced moderation system with ban, kick, mute, purge commands
- Fun interactive commands (dice roll, 8ball, polls, random teams)
- Server management tools (quick setup, rules management)
- Complete console-based administration interface
- Real-time message display from Discord channels

## Current State
✅ Fully functional and ready to use
- All Discord slash commands working
- Console command system implemented
- Gemini AI integration active
- Moderation features with auto-unmute
- Clean console UI with message display

## Recent Changes (November 17, 2025)
- Combined three Discord bot projects into one unified bot
- Added comprehensive console command system with ban, kick, unban, dm, broadcast
- Implemented admin management with op/deop commands
- Integrated Gemini AI for free AI features
- Created modular architecture with separate files for different features
- Added clean console UI with color-coded output
- Implemented real-time Discord message display in console
- Set up auto-unmute checker for timed mutes

## User Preferences
- Bot owner: Marcel (not the original authors from source files)
- Preference: Clean console output with organized message display
- Requirement: All console commands must work without input bugs
- Design: Modular TypeScript architecture with ES modules
- AI provider: Gemini (free alternative to OpenAI)
- Security: Password-protected console commands (BOT_ADMIN_PASSWORD)

## Project Architecture

### Technology Stack
- **Runtime**: Node.js 20
- **Language**: TypeScript with ES modules
- **Discord Library**: discord.js v14
- **AI Provider**: Google Gemini AI (free)
- **Package Manager**: npm

### File Structure
```
/
├── index.ts                 # Main bot entry point with console commands
├── src/
│   ├── aiCommands.ts       # Gemini AI integration (code solver, image analysis)
│   ├── moderation.ts       # Ban, kick, mute, unmute, purge commands
│   ├── funCommands.ts      # Roll, 8ball, coinflip, poll, avatar
│   ├── coolFeatures.ts     # Glitch text, cool roles, memes, status rotation
│   ├── rules.ts            # Server rules management system
│   ├── serverSetup.ts      # Quick server setup with channels
│   ├── muteChecker.ts      # Auto-unmute for expired mutes
│   └── config.ts           # Configuration and data persistence
├── package.json            # Dependencies and scripts
├── tsconfig.json           # TypeScript configuration
└── .gitignore              # Git ignore file
```

### Key Features

#### Discord Slash Commands
- **/solve** - AI code solving with Gemini
- **/imagine** - AI image analysis with Gemini
- **/ban**, **/kick**, **/mute**, **/unmute**, **/purge** - Moderation
- **/roll**, **/8ball**, **/coinflip**, **/poll**, **/randomteam**, **/avatar** - Fun
- **/glitchtext**, **/coolroles**, **/giverole**, **/removerole**, **/meme** - Cool features
- **/quicksetup** - Automated server setup
- **/rules** (view/add/remove/set) - Rules management

#### Console Commands
- **op <username>** - Give bot admin permissions
- **deop <username>** - Remove bot admin permissions
- **list-admins** - Show all bot admins
- **ban <userID> <guildID> <reason>** - Ban user from server
- **kick <userID> <guildID> <reason>** - Kick user from server
- **unban <userID> <guildID>** - Unban user from server
- **dm <userID> <message>** - Send DM to user
- **broadcast <channelID> <message>** - Broadcast to channel
- **help** - Show console commands

### Configuration
The bot stores configuration in `bot-config.json`:
- Admin user IDs
- Muted users with expiration times
- Server rules by guild ID

### Environment Variables
Required:
- `GEMINI_API_KEY` - Google Gemini AI API key (for AI features)

The bot prompts for Discord token on startup (not stored in env for security).

### Workflow
- **Name**: discord-bot
- **Command**: npm start
- **Type**: Console application
- **Auto-restart**: Yes (on code/dependency changes)

## Dependencies
- discord.js - Discord API library
- @google/generative-ai - Gemini AI integration
- chalk - Terminal colors for console UI
- ms - Time duration parsing for mutes
- prompts - Interactive console prompts
- ora - Loading spinners
- dotenv - Environment variables
- typescript & tsx - TypeScript support

## Architectural Decisions

### Modular Design
Each feature set is separated into its own module for:
- Easier maintenance and debugging
- Clear separation of concerns
- Ability to enable/disable features easily
- Code reusability

### Console Command System
- Uses Node.js readline for interactive input
- Clean separation between Discord and console commands
- Admin permission system for security
- Color-coded output for readability

### Data Persistence
- JSON file storage for configuration
- Auto-save on config changes
- Map-based storage for efficient lookups

### AI Integration
- Gemini instead of OpenAI for free tier
- Code solving with syntax highlighting
- Image analysis support
- Error handling for API failures

### Security
- Password protection for console admin commands
- Permission checks for Discord moderation commands
- API keys stored securely in environment
- Discord token prompted at runtime (not stored)

## Usage Instructions

### Starting the Bot
1. Ensure GEMINI_API_KEY is set in environment
2. Run `npm start` or use the workflow
3. Enter Discord bot token when prompted
4. Enter admin password for console access
5. Bot will connect and display ready message

### Adding Bot Admins
1. Use console command: `op <username>`
2. Username can be full tag (User#1234) or just username
3. Admins can use moderation commands on Discord

### Message Display
Discord messages appear in console as:
```
[ServerName] #channel-name Username: message content
```

## Troubleshooting

### Bot not responding to commands
- Check if slash commands are registered (shows in console on startup)
- Verify bot has necessary permissions in Discord server
- Check workflow is running without errors

### Console commands not working
- Ensure you entered the correct admin password
- Check for typos in command syntax
- Use `help` command to see correct usage

### AI commands failing
- Verify GEMINI_API_KEY is set correctly
- Check API quota and rate limits
- Review error messages in console output

## Next Steps / Future Improvements
- Add database support for larger servers
- Implement custom welcome messages
- Add auto-moderation features
- Create web dashboard for management
- Add more AI-powered commands
- Implement logging system for moderation actions
