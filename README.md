# Ann Mmesoma — portfolio website + CMS

A portfolio site with its own content dashboard. Plain HTML, CSS and JavaScript (no build step), with [Supabase](https://supabase.com) for the database, image storage and login.

- **Public site**: `index.html` (home), `blog.html`, `post.html`, `404.html`
- **Dashboard**: `/admin/` — sign in to edit site text, services, projects, process steps, blog posts, and read contact-form messages

Until Supabase is connected, the site shows the starter content in `site/assets/defaults.js`, so you can preview it right away.

---

## Setup (about 15 minutes)

### 1. Create the Supabase project
1. Sign up at supabase.com and create a **New project** (free plan is fine). Pick a region close to your visitors (e.g. Europe West / London for Nigeria).
2. Open **SQL Editor → New query**, paste the whole of `supabase/schema.sql`, and click **Run**.
3. New query again: paste `supabase/seed.sql` and **Run**. This loads the starter content into the CMS.

### 2. Create your login
1. **Authentication → Users → Add user → Create new user**. Use your email and a strong password, and tick **Auto confirm user**.
2. Give that account dashboard access: in **SQL Editor**, run (with your email):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'you@example.com';
   ```
3. Stop strangers from creating accounts: **Authentication → Sign In / Providers** → turn **off** “Allow new users to sign up”.

Only accounts listed in `admins` can change anything. Everyone else can only read published content and send contact messages.

### 3. Connect the site
1. Click **Connect** at the top of your project page (or go to **Project Settings → API**) and copy the **Project URL** and the **anon public** key (newer projects may call it the *publishable* key).
2. Paste both into `site/config.js` and commit:
   ```js
   window.CMS_CONFIG = {
     SUPABASE_URL: "https://xxxx.supabase.co",
     SUPABASE_ANON_KEY: "sb_publishable_..."
   };
   ```
   This key is meant to be public — the database rules protect your data. **Never** put the `service_role` / secret key in this repo.

### 4. Put it online (Cloudflare Pages, free)
1. dash.cloudflare.com → **Workers & Pages → Create** → choose the **Pages** tab → **Import an existing Git repository** → `Soman21/Portfolio`.
2. **Project name**: this becomes your address (e.g. `annmmesoma` → `annmmesoma.pages.dev`).
3. Framework preset: **None**. Build command: *empty*. **Build output directory: `site`**. Save and deploy.
4. Every push to `main` redeploys automatically. Only the `site` folder is published, so the README and SQL files stay private.
5. Custom domain later: project → **Custom domains → Set up a domain**.

`site/_headers` gives the site its security headers. (`wrangler.jsonc` is only used if you deploy as a Cloudflare *Worker* instead of Pages.)

### 5. Use it
Go to `https://your-site/admin/`, sign in, and replace the sample projects with real ones (the starter projects are marked *sample* and show a note on the site until you change them).

### 6. Email alerts for new messages (optional, free)
1. Sign up at resend.com **using the same email you want alerts sent to** (the free test sender can only email your own Resend address). Create an **API key** (sending access).
2. In Supabase **SQL Editor**, store your secrets (encrypted in Supabase Vault):
   ```sql
   select vault.create_secret('re_your_api_key', 'resend_api_key');
   select vault.create_secret('you@example.com', 'notify_email');
   ```
3. Run `supabase/notify.sql`. From then on every contact-form message is emailed to you; **Reply** goes straight to the sender.
4. The first emails may land in spam/promotions: mark them "Not spam".

Safety: the key never touches the website code; an email failure never blocks a message from saving; alerts pause after 20 messages in an hour (all messages are still saved in the dashboard).

### 7. Keeping Supabase awake (automatic)
Free Supabase projects pause after about a week with little database activity. `.github/workflows/keep-supabase-awake.yml` reads one row from the database every **Monday and Thursday**, so that doesn't happen. Nothing to set up: it reads the URL and public key from `site/config.js`.

- See it run: GitHub repo → **Actions → Keep Supabase awake**. You can also click **Run workflow** to run it now.
- If a run fails, GitHub emails you. Usually that means the project was already paused: open Supabase and click **Resume project**.
- GitHub turns off scheduled jobs in public repos after 60 days without activity; the job switches itself back on each run to prevent this.

---

## What's where

| Path | What it is |
|---|---|
| `site/` | **Everything that gets published** |
| `site/index.html`, `site/assets/site.js` | Homepage and its content loading, animations, contact form |
| `site/blog.html`, `site/post.html`, `site/assets/blog.js` | Blog list and single post (Markdown, sanitised) |
| `site/admin/` | The dashboard |
| `site/assets/style.css` | All public-site styles (brand: black `#000000` + lime `#BDFE00`) |
| `site/assets/defaults.js` | Starter content shown before Supabase is connected |
| `site/assets/shots.js` | Built-in project illustrations, used when a project has no image |
| `supabase/schema.sql` | Tables, security rules, image bucket |
| `supabase/seed.sql` | Starter content for the CMS |
| `site/_headers` | Security headers (content security policy etc.) |
| `supabase/notify.sql` | Email alerts for new messages |
| `.github/workflows/keep-supabase-awake.yml` | Twice-weekly database read so Supabase never pauses |
| `wrangler.jsonc` | Only for deploying as a Cloudflare Worker |

## Security notes
- Database rules (row level security) are the real protection; the dashboard's buttons are just convenience.
- Visitors can **send** contact messages but never read them. Messages have length and email-format checks; the form has a hidden spam trap.
- Everything from the database is inserted as text, never as code. Blog posts are Markdown, cleaned with DOMPurify before display.
- External scripts are pinned to exact versions with integrity hashes, and the content security policy only allows scripts from this site and jsDelivr.
- Images: JPG, PNG, WebP or GIF up to 5 MB, uploaded only by the admin (SVG is blocked because it can carry scripts).

## Local preview
From the repo, in the terminal:
```
cd site && python3 -m http.server 8000
```
then open http://localhost:8000.
