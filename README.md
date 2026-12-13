# Ann Mmesoma — portfolio website + CMS

A portfolio site with its own content dashboard. Plain HTML, CSS and JavaScript (no build step), with [Supabase](https://supabase.com) for the database, image storage and login.

- **Public site**: `index.html` (home), `blog.html`, `post.html`, `404.html`
- **Dashboard**: `/admin/` — sign in to edit site text, services, projects, process steps, blog posts, and read contact-form messages

Until Supabase is connected, the site shows the starter content in `assets/defaults.js`, so you can preview it right away.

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
2. Paste both into `config.js` and commit:
   ```js
   window.CMS_CONFIG = {
     SUPABASE_URL: "https://xxxx.supabase.co",
     SUPABASE_ANON_KEY: "sb_publishable_..."
   };
   ```
   This key is meant to be public — the database rules protect your data. **Never** put the `service_role` / secret key in this repo.

### 4. Put it online (Cloudflare, free)
1. dash.cloudflare.com → **Workers & Pages → Create** → import the GitHub repo `Soman21/Portfolio`. No build command is needed.
2. `wrangler.jsonc` tells Cloudflare to serve the repo as a static site; `.assetsignore` keeps the README, SQL files and config off the public site.
3. Give it a public address: open the project → **Settings → Domains & Routes** → enable the **workers.dev** address (looks like `portfolio.<your-subdomain>.workers.dev`).
4. Every push to `main` redeploys automatically.
5. Custom domain: **Settings → Domains & Routes → Add → Custom domain**.

`_headers` gives the site its security headers on Cloudflare. (`vercel.json` holds the same headers in case you ever move to Vercel.)

### 5. Use it
Go to `https://your-site/admin/`, sign in, and replace the sample projects with real ones (the starter projects are marked *sample* and show a note on the site until you change them).

---

## What's where

| Path | What it is |
|---|---|
| `index.html`, `assets/site.js` | Homepage and its content loading, animations, contact form |
| `blog.html`, `post.html`, `assets/blog.js` | Blog list and single post (Markdown, sanitised) |
| `admin/` | The dashboard |
| `assets/style.css` | All public-site styles (brand: black `#000000` + lime `#BDFE00`) |
| `assets/defaults.js` | Starter content shown before Supabase is connected |
| `assets/shots.js` | Built-in project illustrations, used when a project has no image |
| `supabase/schema.sql` | Tables, security rules, image bucket |
| `supabase/seed.sql` | Starter content for the CMS |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare config: what to serve, and what to keep private |
| `_headers`, `vercel.json` | Security headers (content security policy etc.) for Cloudflare Pages / Netlify and Vercel |

## Security notes
- Database rules (row level security) are the real protection; the dashboard's buttons are just convenience.
- Visitors can **send** contact messages but never read them. Messages have length and email-format checks; the form has a hidden spam trap.
- Everything from the database is inserted as text, never as code. Blog posts are Markdown, cleaned with DOMPurify before display.
- External scripts are pinned to exact versions with integrity hashes, and the content security policy only allows scripts from this site and jsDelivr.
- Images: JPG, PNG, WebP or GIF up to 5 MB, uploaded only by the admin (SVG is blocked because it can carry scripts).

## Local preview
From the repo root, in the terminal:
```
python3 -m http.server 8000
```
then open http://localhost:8000.
