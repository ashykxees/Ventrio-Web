# Ventrio Welcome Bot

A separate Discord bot. When someone joins the server it:

1. Creates a private `welcome-username` channel in category `1588308816934731848`. Only the member, the bot and the roles that can see that category have access. Discord makes channel names lowercase.
2. Says "Hey @username! Welcome to Ventrio, do you have any projects you're currently working on?"
3. Replies to the member's answers with friendly scripted messages. There are three questions: their project, the hardest part, and what they want from Ventrio.
4. Says "Well you seem like a very cool person, welcome to Ventrio!" and posts a welcome embed with **Visit the website** and **View #info** buttons.

It stores nothing: the member's ID is in the channel topic, and the bot reads the chat to see where it left off, so restarts are safe. When the category reaches Discord's 50-channel limit, the oldest welcome channel is deleted. If a member leaves before finishing, their channel is deleted.

Edit the wording in `welcome.js`.

## 1. Create the bot in Discord

1. Go to https://discord.com/developers/applications → **New Application** (e.g. "Ventrio Welcome").
2. **Bot** tab → **Reset Token** → copy it (this is `WELCOME_BOT_TOKEN`).
3. Same tab, under **Privileged Gateway Intents**: turn on **Server Members Intent** and **Message Content Intent** → **Save Changes**.
4. Copy the **Application ID** from **General Information**, then open this link with it filled in to add the bot to the server:
   `https://discord.com/oauth2/authorize?client_id=APPLICATION_ID&scope=bot&permissions=268553232`
   (Manage Channels, Manage Roles, View Channels, Send Messages, Embed Links, Attach Files, Read Message History.)
5. If the welcome category is private, open its settings → **Permissions** → add the bot's role and allow **View Channel**, **Manage Channels** and **Manage Permissions**.

## 2. Run it on Railway

1. In the Ventrio Railway project: **New** → **GitHub Repo** → `Ventrio-Web`.
2. Open the new service → **Settings** → **Root Directory** → `/welcome-bot`.
3. Save the token as `WELCOME_BOT_TOKEN` wherever you keep your other bot tokens (e.g. **Project Settings → Shared Variables**). Then open the welcome bot service → **Variables** → add `WELCOME_BOT_TOKEN` with the value `${{shared.WELCOME_BOT_TOKEN}}`. If the token is stored on another service instead, use `${{ServiceName.WELCOME_BOT_TOKEN}}`.
4. Deploy. The logs should say `Welcome bot online as ...`.

No database, volume, domain or port is needed.

| Variable              | Required | What it does                                                     |
| --------------------- | -------- | ---------------------------------------------------------------- |
| `WELCOME_BOT_TOKEN`   | Yes      | The welcome bot's token                                          |
| `WELCOME_CATEGORY_ID` | Optional | Category for welcome channels. Defaults to `1588308816934731848` |
| `INFO_CHANNEL_ID`     | Optional | #info channel for the button. Defaults to `1560115008053186641`  |
| `SITE_URL`            | Optional | Website button link. Defaults to `https://ventrio.xyz`           |

## Develop

```bash
cd welcome-bot
npm install
npm test
WELCOME_BOT_TOKEN=... npm start
```
