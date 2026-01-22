Deployment options to keep the bot online 24/7

Preflight checklist
- In the Discord Developer Portal for your bot, enable the following (if your bot needs them):
  - "Server Members Intent" (Privileged)
  - "Message Content Intent" (Privileged)
  - Save changes.
- Ensure your `.env` contains `TOKEN` and any other env vars used (e.g. `PREFIX`, `ROLE_ID`, `MAX_DMS`).

Option A — Render (recommended, simple)
1. Push this repo to GitHub.
2. Create a new Web Service on Render.
3. Connect your GitHub repo.
4. Set the Build Command: `npm ci`
5. Set the Start Command: `node index.js` (or use `pm2 start ecosystem.config.js`)
6. Add environment variables in Render's dashboard (`TOKEN`, etc.).
7. Deploy — Render keeps the service running 24/7 on paid tiers.

Option B — Railway
1. Push repo to GitHub.
2. Import project into Railway.
3. Set `start` to `node index.js` and add env vars in Railway UI.
4. Deploy; pay for always-on if required.

Option C — DigitalOcean / VPS + PM2 (lowest cost, more control)
1. Create an Ubuntu droplet.
2. SSH into it and run:

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt update && sudo apt install -y nodejs git
sudo npm install -g pm2
```
3. Clone your repo, install deps and start with PM2:

```bash
git clone <your-repo-url> bot
cd bot
npm ci
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```
4. Follow the printed `pm2 startup` instructions to enable launch on reboot.

Option D — Replit (quick demo)
1. Create a Replit, import from GitHub.
2. Add secrets (`TOKEN`, etc.).
3. Enable the always-on / Hacker plan for 24/7.

Docker option (Cloud Run / Fly / Docker host)
1. Build image:

```bash
docker build -t deepwoken-bot:latest .
```
2. Push to registry and deploy to Cloud Run/Fly/ECS.

Notes and troubleshooting
- If you see "Used disallowed intents" on login, enable the required intents in the Developer Portal and restart the bot.
- Ensure `TOKEN` is kept secret and set as an environment variable on the host — do NOT commit `.env` to GitHub.

If you want, I can:
- Prepare a GitHub Actions workflow for automatic deploys to a VPS via SSH (you'd add the secrets), or
- Walk through one provider step-by-step and help finish the deploy.
