# Nolton.OS

Nolton.OS is Nolton Africa's internal operating system: one place for projects, tasks, the team directory, the shared calendar, finances (admin only), goals, and notes/SOPs — replacing scattered spreadsheets.

This README is written for a non-technical reader. It walks through everything step by step: setting up the database, running the app on your computer, and putting it live on the internet. You don't need to know how to code to follow it — you just need to be comfortable copying and pasting.

If you get stuck on any step, that's normal — just re-read it slowly, or ask whoever set this project up for you for help on that one step.

---

## What you're setting up, in plain terms

The app is built from three pieces that all need to be connected to each other:

1. **Supabase** — this is the database (where all your projects, tasks, invoices, etc. actually live) and the login system (who can sign in). Think of it as the filing cabinet and the front-door lock.
2. **Anthropic (Claude)** — this is the AI that reads uploaded workplan documents (Word/Excel/PDF) and turns them into a list of tasks automatically.
3. **Vercel** — this is where the actual website gets hosted so your team can visit a real web address and use it.

You'll create a free account with Supabase and Vercel, and an account with Anthropic, then connect them together using a handful of settings called "environment variables." That's most of what this guide walks through.

---

## Part 1 — Create your Supabase project (the database)

1. Go to [supabase.com](https://supabase.com) and sign up (or sign in).
2. Click **New project**. Give it a name like "Nolton OS", choose a region close to Nigeria (e.g. one in Europe — Supabase doesn't have an African region yet), and set a database password (save it somewhere safe — a password manager is ideal).
3. Wait a minute or two for the project to finish setting up.
4. In the left sidebar, click **Project Settings** (the gear icon) → **API**. You'll need three values from this page later:
   - **Project URL** (looks like `https://xxxxxxxxxxxx.supabase.co`)
   - **anon public** key (a long string of letters/numbers)
   - **service_role** key (another long string — keep this one extra private, it has full access to your database)

### Run the database setup script

This step creates all the tables (Projects, Tasks, Invoices, etc.) and — critically — the security rules that stop a regular team member from ever being able to see the Finances section, even if they tried to access it directly.

1. In your Supabase project, click **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Open the file [`supabase/migrations/0001_init.sql`](./supabase/migrations/0001_init.sql) from this project in a text editor, select everything, and copy it.
4. Paste it into the Supabase SQL Editor and click **Run**.
5. You should see "Success. No rows returned." That means your database is ready.

This single script sets up:
- Every table the app needs (profiles, projects, tasks, invoices, expenses, meetings, goals, notes, and more)
- **Row Level Security (RLS)** policies — database-enforced rules like "only admins can see invoices" and "team members can only see projects they're assigned to." These rules run inside the database itself, so they can't be bypassed by anyone calling the app's API directly, only through the app's normal screens.
- A private file storage bucket called `workplans` for uploaded workplan documents.

### Turn on email sign-in

1. In Supabase, go to **Authentication** → **Providers**, and make sure **Email** is enabled (it is by default).
2. Go to **Authentication** → **URL Configuration**. Set the **Site URL** to the web address your app will live at once it's deployed (Part 6 below will give you this address — you can come back and update this field afterward). While developing locally, you can leave/set it to `http://localhost:3000`.
3. Under **Redirect URLs**, add both:
   - `http://localhost:3000/auth/callback`
   - `https://<your-deployed-address>/auth/callback` (add this once you have it from Part 6)

This is what allows the "invite a team member" emails to correctly send people to a working link.

---

## Part 2 — Get an Anthropic (Claude) API key

This powers the "upload a workplan and get tasks automatically" feature.

1. Go to [console.anthropic.com](https://console.anthropic.com) and sign up or sign in.
2. Go to **API Keys** and click **Create Key**. Copy the key (it starts with `sk-ant-`) — you won't be able to see it again, so paste it somewhere safe temporarily.
3. Make sure your Anthropic account has billing set up — the workplan feature makes a paid API call each time someone uploads a document. Usage is normally very cheap (a few cents per upload), but it does require a payment method on file.

---

## Part 3 — Environment variables (connecting everything together)

"Environment variables" are just a list of settings the app reads when it starts up — things like your Supabase address and API keys. There's a template file called `.env.example` in this project. You'll copy it and fill in your real values.

| Variable | Where to get it | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL | |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → anon public key | Safe to expose to browsers |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → service_role key | **Never** share this or put it in the browser — server only |
| `ANTHROPIC_API_KEY` | console.anthropic.com → API Keys | Used only on the server for workplan extraction |
| `NEXT_PUBLIC_SITE_URL` | The web address your app lives at | `http://localhost:3000` locally, your real Vercel address once deployed |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | You choose these | Used once by the seed script to create the first admin account (see Part 5) |
| `SEED_MEMBER_EMAIL` / `SEED_MEMBER_PASSWORD` | You choose these | Used once by the seed script to create a sample team member |

---

## Part 4 — Run the app on your own computer (optional, for testing)

You'll need [Node.js](https://nodejs.org) installed (version 20 or newer) and a terminal (Terminal on Mac, Command Prompt/PowerShell on Windows).

```bash
# 1. Install the project's dependencies
npm install

# 2. Copy the environment variable template and fill in your real values
cp .env.example .env.local
# now open .env.local in a text editor and paste in your Supabase/Anthropic values

# 3. Start the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. You'll land on the sign-in page — see Part 5 to create your first login.

---

## Part 5 — Create your first admin account (and sample data)

You have two options:

### Option A — Run the seed script (fastest, gives you demo data too)

This creates one admin account, one sample team member, two sample projects with tasks, and one sample invoice, so the app is immediately full of realistic-looking data you can explore.

1. In `.env.local`, set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` to the login you want for yourself, and `SEED_MEMBER_EMAIL` / `SEED_MEMBER_PASSWORD` for the sample team member.
2. Run:
   ```bash
   npm run seed
   ```
3. Sign in at `/login` with the admin email/password you chose.

### Option B — Invite yourself as the very first admin manually

If you'd rather not run demo data:

1. In Supabase, go to **Authentication** → **Users** → **Add user** → **Create new user**. Enter your email and a password, and tick **Auto Confirm User**.
2. Go to the **Table Editor** → `profiles` table. Find the row with your email (it's created automatically) and change its `role` column from `member` to `admin`.
3. Sign in at `/login` (or your deployed address) with the email/password you just created.

From then on, use the **Team** page inside the app to invite everyone else — that sends them a proper email invite and lets you set their role without touching Supabase directly again.

---

## Part 6 — Deploy to Vercel (put it live on the internet)

1. Push this project to a GitHub repository (if it isn't already there).
2. Go to [vercel.com](https://vercel.com), sign up or sign in, and click **Add New → Project**.
3. Import the GitHub repository for this project.
4. Vercel will detect it's a Next.js app automatically — you don't need to change any build settings.
5. Before clicking Deploy, open **Environment Variables** and add every variable from the table in Part 3 (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `NEXT_PUBLIC_SITE_URL`). You can leave the `SEED_*` ones out here — those are only needed once, locally, for the seed script.
   - For `NEXT_PUBLIC_SITE_URL`, use the Vercel address you're about to get, e.g. `https://nolton-os.vercel.app` (you can add/update this after the first deploy once you know the exact address, then redeploy).
6. Click **Deploy**. After a minute or two, Vercel gives you a live web address.
7. Go back to Supabase → **Authentication** → **URL Configuration** and:
   - Set **Site URL** to your real Vercel address.
   - Add `https://<your-vercel-address>/auth/callback` to **Redirect URLs**.
8. That's it — share the Vercel address with your team so they can bookmark it.

Whenever you push new changes to GitHub, Vercel automatically redeploys the live site.

---

## Everyday use: inviting your team

Once you're signed in as an admin:

1. Go to **Team** → **Invite**.
2. Enter their email, name, role (Admin or Team member), and title.
3. They'll receive an email with a link. Clicking it lets them set their own password and takes them straight into the app.
4. If someone leaves the firm, use **Deactivate** on their team card instead of deleting them — this keeps their history (past tasks, notes they wrote) intact but stops them from logging in.

---

## How permissions work (for your own understanding)

- **Admin** (the Managing Director and anyone designated): sees and manages everything — every project, Finances, Team management.
- **Team member**: only sees projects they lead, are a member of, or have a task on — and only the tasks inside those projects. They never see Finances, contract values, invoices, or expenses, and cannot see other people's projects. This is enforced inside the database itself (not just hidden on screen), so it holds even if someone tried to call the underlying API directly.
- Everyone (both roles) can see the shared Team directory, Calendar, Goals & KPIs, and Notes & SOPs.

---

## A note on the workplan upload feature

When an admin or project lead uploads a Word, Excel, or PDF workplan on a project page:

1. The original file is stored privately in Supabase Storage, attached to that project.
2. The app extracts the text/tables from the document.
3. That text is sent to Claude (Anthropic's AI), which reads it and returns a structured list of activities.
4. You get a review screen where you can edit titles and dates, assign each activity to a real team member, tick/untick which ones to keep, and bulk-assign several at once.
5. Only once you click **Confirm** are tasks actually created — nothing happens automatically without your review.
6. If you re-upload a revised workplan later, you choose whether to just add new activities, or replace tasks that are still "To Do" — tasks already marked "In Progress" or "Done" are never touched or deleted.

---

## Technical reference (for developers maintaining this project)

### Stack
- **Frontend/Backend**: Next.js 14 (App Router), React, Tailwind CSS
- **Database/Auth/Storage**: Supabase (Postgres + Row Level Security, Supabase Auth, Supabase Storage)
- **AI**: Anthropic API (Claude), called via forced tool-use for guaranteed structured JSON
- **Deployment**: Vercel

### Project structure
- `supabase/migrations/0001_init.sql` — the entire schema, RLS policies, and storage bucket setup. This is the source of truth for permissions.
- `src/app/(app)/` — the authenticated app (dashboard, projects, team, calendar, finances, goals, notes), behind a shared layout that loads the current user's profile server-side.
- `src/app/login`, `src/app/accept-invite`, `src/app/auth/callback` — unauthenticated auth flows.
- `src/lib/actions/` — Next.js Server Actions that perform writes; each one re-checks the caller's role in addition to relying on RLS (defense in depth).
- `src/lib/supabase/` — the three Supabase client constructors: `client.ts` (browser), `server.ts` (server components/actions, cookie-bound, RLS-respecting), `admin.ts` (service-role, used only for the invite flow and seed script).
- `src/lib/workplan/` — the workplan extraction pipeline (file→text→Claude→structured activities).
- `src/middleware.ts` — refreshes the Supabase session on every request and redirects unauthenticated users to `/login`.

### Why contract value/currency live in a separate table
`project_financials` is a separate table from `projects`, with its own admin-only RLS policy — mirroring `invoices`/`expenses`. Postgres Row Level Security is row-level, not column-level, so if contract value were just a column on `projects`, a team member's own valid session token could still retrieve it via a direct REST call even though the UI never shows it to them. Splitting it into its own table makes that literally impossible: the column doesn't exist on any row a member's token can read.

### Local development commands
```bash
npm install       # install dependencies
npm run dev       # start the dev server at localhost:3000
npm run build     # production build (also used by Vercel)
npm run seed      # populate demo data (see Part 5)
```

### Known accepted dependency risk
`xlsx` (SheetJS) has open advisories with no upstream fix at the time of writing. It's only ever invoked on files uploaded by an admin or project lead through the workplan upload flow (not public/anonymous input), which limits exposure. If this becomes a concern, consider swapping in `exceljs` for `.xlsx` parsing.
