DeepwokenBot — Gank DM helper

Setup

- Copy `.env.example` to `.env` and set `TOKEN` (bot token) and optionally `ROLE_ID` and `PREFIX`.
- Install dependencies:

```bash
npm install
```

- Enable the `GUILD MEMBERS` (privileged) intent in the Discord Developer Portal for your bot.

Usage

- Start the bot:

```bash
npm start
```

- In server chat type:

  - `!gank @Role` — if you are in a voice channel the bot will create a temporary invite to your VC and DM all members with `@Role` the invite.
  - `!gank @Role https://discord.gg/abc123` — provide an invite link if you're not in a VC.

Notes

- The bot sends DMs one-by-one and waits briefly between messages to reduce rate-limit issues. Some users may have DMs closed; those will fail silently.
- To target a default role every time, set `ROLE_ID` in `.env` (you can find the role ID by enabling Developer Mode in Discord and right-clicking the role).
