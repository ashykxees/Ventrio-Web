# Ventrio Web

**Build Better Together.** — the website for Ventrio, a community for young entrepreneurs ages 13–19 to learn business, build ideas, compete, connect, and grow in faith.

- **Stack:** Next.js 16 (App Router) · Auth.js v5 (Discord OAuth2) · Prisma 6 + SQLite · Tailwind CSS v4
- **Brand:** Charcoal `#0B0B0D` background, cream `#F5F5F0` text and warm gold `#D4AF6B` for the V logo, buttons and accents. Bricolage Grotesque for headlines, Source Sans 3 for body text. Home page photos are set in `lib/photos.ts`, member quotes in `lib/testimonials.ts`, and the founder story in `lib/founder.ts`. Logo files live in `public/brand/`.

## Pages

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Headline, founder story, what Ventrio offers, member quotes, upcoming events | Public |
| `/about` | Mission, vision, who we serve, values | Public |
| `/academy`, `/academy/[id]` | Lessons, classes, resources, coaching (filter by category/type) | Public; registration requires sign-in |
| `/events`, `/events/[id]` | Event listings (filter by type/date) and registration | Public; registration requires sign-in |
| `/competitions`, `/competitions/[id]` | How competitions work, details, submission form, private feedback | Public; submissions require sign-in |
| `/community` | Community overview, guidelines, Discord invite | Public |
| `/careers` | Become a Ventrio Coach: positions, expectations, Discord-gated application | Public; applying requires sign-in (open before launch) |
| `/login` | Sign in with Discord | Public |
| `/profile` | Profile & socials: name, handle, bio, visibility, social links | Signed-in members |
| `/profile/coaching` | Business & coaching: expertise, skills, experience shown on the public profile | Active coaches only (Discord role checked server-side) |
| `/profile/products` | Apps & Products: paste a link, the site builds a card from the page's title, description, logo and thumbnail | Signed-in members |
| `/settings` | Privacy controls, sign out, delete account | Signed-in members |
| `/members/[handle]` | Public member profile (only if the member opts in) | Public |
| `/admin/*` | Manage events, lessons, competitions, submissions, announcements, coach applications | Admins only |
| `/privacy`, `/terms`, `/contact` | Placeholder policies and support | Public |

No events, lessons, competitions, prizes or testimonials are pre-filled. Every list shows a friendly empty state until an admin publishes real content.

## Run locally

```bash
npm install
cp .env.example .env        # then fill in the values below
npx prisma migrate dev      # creates prisma/dev.db
npm run dev                 # http://localhost:3000
```

Other scripts: `npm run build`, `npm start` (runs `prisma migrate deploy` first), `npm run lint`, `npm run format`.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | SQLite file. Local: `file:./dev.db`. Railway: `file:/app/data/ventrio.db` |
| `AUTH_SECRET` | Yes | Session secret. Generate with `npx auth secret` or `openssl rand -base64 32` |
| `AUTH_DISCORD_ID` | Yes | Discord application **Client ID** |
| `AUTH_DISCORD_SECRET` | Yes | Discord application **Client Secret** (server only) |
| `AUTH_URL` | Recommended | Public site URL, e.g. `https://ventrio.org` |
| `ADMIN_DISCORD_IDS` | Yes, for admin | Comma-separated Discord user IDs allowed into `/admin` |
| `DISCORD_INVITE_URL` | Optional | Discord invite used across the site. Defaults to `https://discord.gg/J5y9A8Asch` |
| `SITE_LAUNCHED` | Yes | `false` = teaser page only; `true` = full site + one-time launch DMs |
| `DISCORD_BOT_TOKEN` | Yes, for teaser | Bot token from the same Discord application (auto-join + launch DM) |
| `CALENDLY_URL` | Optional | Interview booking link for coach applicants. Defaults to `https://calendly.com/ggriffin15/ventrio-coach-interview` |
| `DISCORD_APPLICATIONS_WEBHOOK_URL` | Optional | Discord webhook URL that receives new coach applications |
| `COACH_ROLE_IDS` | Optional | Discord role IDs that unlock `/coach`. Defaults to `1560107594020814888,1560110258217558068,1560110027262525450` |
| `LEADERSHIP_ROLE_IDS` | Optional | Discord role IDs that also get the leadership area (`ADMIN_DISCORD_IDS` always do) |
| `DISCORD_SCHEDULE_CHANNEL_ID` | Optional | Channel for the coaching schedule embed. Defaults to `1560120142627733504` |
| `DISCORD_WELCOME_CATEGORY_ID` | Optional | Category for new members' private welcome channels. Defaults to `1588308816934731848`; `off` disables them |
| `DISCORD_INFO_CHANNEL_ID` | Optional | #info channel linked from the welcome embed. Defaults to `1560115008053186641` |
| `DISCORD_WORKSHOP_CHANNEL_ID` | Optional | Channel linked at the bottom of the schedule embed (e.g. #workshop-announcements) |
| `COACH_INTERVIEW_URL` | Optional | Link in the "Accepted" application DM. Defaults to `https://calendly.com/ggriffin15/ventrio-coach-interview` |
| `DISCORD_GUILD_ID` | Optional | Discord server ID; looked up from the invite link when blank |
| `CONTACT_EMAIL` | Optional | Support email shown on `/contact` and in the footer (default `ventrio267@gmail.com`) |

Secrets are only read on the server. Nothing secret is exposed to the browser.

## Discord OAuth setup

1. Go to <https://discord.com/developers/applications> → **New Application** → name it "Ventrio".
2. Open **OAuth2** in the sidebar.
3. Copy **Client ID** → `AUTH_DISCORD_ID`. Click **Reset Secret**, copy it → `AUTH_DISCORD_SECRET`.
4. Under **Redirects**, add the callback URL for every environment and click **Save Changes**:
   - Local: `http://localhost:3000/api/auth/callback/discord`
   - Production: `https://<your-domain>/api/auth/callback/discord`
5. Set `AUTH_SECRET` and `AUTH_URL` and restart/redeploy.

Ventrio requests only the `identify` scope (username, display name, avatar). It never asks for email, servers, or a Discord token.

## Teaser & launch

Until `SITE_LAUNCHED=true`, visitors only see the teaser on `/` (plus `/login`, `/privacy`, `/terms`, `/contact`); every other page redirects to it. Admins see the full site with a preview banner.

Signing in on the teaser requests the `identify` and `guilds.join` scopes, adds the member to the Discord server, and puts them on the launch waitlist. When you set `SITE_LAUNCHED=true` and redeploy, the bot DMs every waitlisted member once (members can opt out on the teaser). `/admin` shows waitlist counts and a button to send any pending launch DMs.

**Bot setup (one time):**

1. In the same Discord application as `AUTH_DISCORD_ID`, open **Bot** → **Reset Token** → copy it into `DISCORD_BOT_TOKEN`.
2. Open **OAuth2 → URL Generator**, tick the **bot** scope, then the **Create Instant Invite** permission. Open the generated URL and add the bot to the Ventrio server.
3. Redeploy. Members who signed in before this change need to sign in again to grant `guilds.join`.

## Admin setup

1. In Discord: **User Settings → Advanced → Developer Mode** on.
2. Right-click your name → **Copy User ID**.
3. Add it to `ADMIN_DISCORD_IDS` (comma-separate multiple IDs) and redeploy.
4. Sign in, then open `/admin` (an **Admin** link appears in the header).

Admin access is checked on the server for every admin page and every admin action. It comes only from this env var, never from a profile field the user can edit.

## Coach Dashboard (`/coach`)

A private workspace for coaches: weekly sessions, requests, project payroll, lessons & resources, tasks, performance reviews, announcements, policies and in-app notifications. Leadership tools live under `/coach/leadership`.

- **Coach access** comes from Discord roles. The site reads the member's roles in the Ventrio server with `DISCORD_BOT_TOKEN` (the bot must be in the server) and lets in anyone holding one of `COACH_ROLE_IDS`. Roles are re-checked every 5 minutes, so removing the role removes access. Leadership can also deactivate a coach (records are kept).
- **Leadership access**: everyone in `ADMIN_DISCORD_IDS`, plus optional `LEADERSHIP_ROLE_IDS`.
- Works before launch (`SITE_LAUNCHED=false`); not linked from public pages and not indexed.
- Operational rules (session types, durations, platforms, deadlines, compensation details, rating scale…) are set at `/coach/leadership/settings`. Anything not established by the brief starts as "Not configured".
- Payroll is record-keeping only: approving work creates a pending record; marking it paid is a separate, confirmed, logged step. Nothing sends money.
- Materials and attachments are shared as links (e.g. Google Drive); there is no file upload yet. Notifications are in-app only.
- **Discord bot (gateway):** the server connects the bot to Discord on start (`instrumentation.ts` → `lib/coach/gateway.ts`). Coaches run `/startcall` in their voice channel and `/endcall` afterwards; everyone who joined gets a DM with a 1–5 star rating and a required comment, shown anonymously on the coach's Performance page. The Discord app must not have an "Interactions Endpoint URL" set, or slash commands go there instead of the bot.
- **Schedule board:** the bot keeps one embed of upcoming coaching calls in `DISCORD_SCHEDULE_CHANNEL_ID` (default `1560120142627733504`), updated whenever sessions change. The bot needs **View Channel**, **Send Messages** and **Embed Links** there.
- **Welcome channels:** when someone joins the server, the bot opens a private `welcome-username` channel in `DISCORD_WELCOME_CATEGORY_ID` (same roles as the category, plus the member and the bot), asks about their projects, replies to three answers with scripted messages (`lib/welcome.ts`), then says "Well you seem like a very cool person, welcome to Ventrio!" and posts a welcome embed with website and #info buttons. In the Developer Portal → Bot, turn on **Server Members Intent** and **Message Content Intent**; without them the bot runs with welcome channels off. The bot needs **Manage Channels** and **Manage Roles** on that category. When it hits Discord's 50-channel limit, the oldest welcome channel is deleted; a member's unfinished channel is deleted if they leave.
- Active coaches get a coach badge on their public profile.
- Rule tests: `npm test`.

## Apps & Products

- Link previews are fetched on the server only. Links to localhost, private networks or cloud metadata addresses are rejected, redirects are re-checked, and pages are read with a 6 s timeout and 512 KB cap.
- If a site can't be read, the product is still saved with a basic card (hostname as the title). Members can press **Refresh** later.
- Digital products require an uploaded image (PNG, JPG, WebP or GIF, max 2 MB, checked by file signature). Images are stored in SQLite on the Railway volume and served from `/api/products/[id]/image` only when the owner's profile is public and shows products (or to the owner).
- `next.config.ts` raises the Server Action body limit to 3 MB for these uploads.

## Deploy (Railway)

1. Create a service from this repo.
2. Add a **Volume** mounted at `/app/data` (keeps the SQLite database across deploys).
3. Set the environment variables above, with `DATABASE_URL=file:/app/data/ventrio.db` and `AUTH_URL=https://<your-domain>`.
4. Build command: `npm run build`. Start command: `npm start` (applies migrations, then starts Next.js on `$PORT`).
5. Add the production callback URL to the Discord application (see above).

## Database & access rules

Schema: `prisma/schema.prisma` · Migrations: `prisma/migrations/`.

| Table | Purpose |
| --- | --- |
| `User`, `Account`, `Session` | Auth.js tables. Sessions are stored in the database; the browser only holds an HTTP-only cookie. |
| `Profile` | One per member, linked to the stable Discord user ID. Editable fields plus per-field visibility flags. Private by default. |
| `Event` | Title, description, type, start/end (UTC) + timezone, format/location, capacity, registration mode/link, organizer, status |
| `Lesson` | Academy item: title, description, details, instructor, type, category, optional schedule, registration status, capacity, resource link |
| `Competition` | Details, eligibility, requirements, judging criteria, prizes (+ verified flag), dates, phase, admin-configured submission fields |
| `Submission` | One per member per competition; answers, status, score, feedback |
| `Registration` | A member's registration for an event or lesson (confirmed/cancelled) |
| `Announcement` | Admin announcements shown on Home and Community |

SQLite has no row-level security, so the equivalent rules are enforced in server code (`lib/session.ts`, `app/actions/*`):

- Members can only update their **own** profile, privacy settings, registrations and submissions — the user ID always comes from the server session, never from the form.
- Public profile pages return only profiles marked public, and only the fields the member chose to show. Discord IDs, internal IDs and account data are never rendered.
- Submission scores and feedback are shown only to the submitting member and admins.
- Prizes stay hidden until an admin marks them verified.
- Every admin page and action re-checks `ADMIN_DISCORD_IDS` on the server.

## Testing checklist

- [ ] Sign in with Discord → lands on `/profile`; a profile is created with your Discord name and avatar
- [ ] Cancel on the Discord consent screen → back on `/login` with a friendly message
- [ ] Sign out from the header or `/settings`
- [ ] Edit profile: validation errors show inline; Save and Cancel work; preview updates live
- [ ] Privacy: profile private by default → `/members/<handle>` returns 404; make it public → page loads with only the allowed fields
- [ ] Second account cannot see the first account's private profile or edit it
- [ ] Admin: non-admin gets 404 on `/admin`; admin can create, edit, publish, archive and delete events, lessons, competitions, announcements
- [ ] Events: register, see spots left, cancel; full events block registration; external links open
- [ ] Competitions: submit while Open, edit until review starts; admin sets status/score/feedback; member sees it, others don't
- [ ] Delete account in `/settings` removes the profile and related data

## Protecting younger members

Ventrio collects only Discord identity data and optional profile fields — no date of birth, email, address or school. Profiles are private by default. Review the placeholder `/privacy` and `/terms` pages against applicable child and teen privacy laws (e.g. COPPA) before launch.
