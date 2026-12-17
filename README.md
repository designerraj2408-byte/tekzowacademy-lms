# Tekzow Academy LMS

Next.js (App Router, TypeScript strict) + Supabase (Postgres, Auth, Storage, RLS).
Built in phases from the Tekzow Academy LMS Development Specification v1.0.

## Status

| Phase | State |
| --- | --- |
| 1 Foundation (auth, roles, RLS) | Done |
| 2 Public site and catalogue | Done |
| 3 Student learning (enrolment, player, progress, notes, bookmarks) | Done |
| 4 Assessments (assignments, quizzes, grading, notifications) | Done |
| 5 Payments (Razorpay) | **Deferred**: paid courses show "Enroll now" but checkout is not live |
| 6 Teacher portal (course builder, review workflow, roster, live classes) | Done |
| 7 Admin portal (users, roles, enrolment grants, courses, categories, reports + CSV, announcements, audit log) | Done, except orders/coupons/refunds (with payments) and certificates |
| 8 Hardening (security headers, rate limits, error handling, health check, isolation tests, CI) | Done; see [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) for owner tasks |

Videos are YouTube (upload as **Unlisted**); the provider is abstracted in `src/features/learning/video.ts`.

### Course publishing workflow

Teachers create drafts (`/teacher/courses/new`), build the curriculum and submit for review.
Only admins publish (`/admin/reviews`). The database enforces this: teachers cannot set a
course to `published`, change the price of a published course, or edit courses they don't teach.

Admins make someone a teacher on **Admin → Users → (user) → Roles**, then assign them to a course
on **Admin → Courses → (course) → Teachers**.

### Admin portal

- Every admin change goes through a database function that re-checks the caller is an active admin.
- **Admin** and **Super Admin** roles can only be granted or removed by a super admin, and nobody can
  remove their own admin access or deactivate themselves.
- Role, account status, enrolment, course status, teacher assignment, pricing and category changes
  are written to `audit_logs` by database triggers. Admins can read the log; nobody can edit or delete it.
- Reports (`/admin/reports`) use real data only; revenue and orders show "—" until payments are live.

### Installable app (PWA)

The site can be installed on phones and desktops ("Add to Home Screen" / the install icon in the
address bar). `src/app/manifest.ts` describes the app; `public/sw.js` is a deliberately small service
worker: it caches only build assets and icons, **never pages** (they contain private learner data),
and shows `/offline` when there is no connection. It registers in production builds only.
Icons in `public/icons` are placeholders from the "T" mark: replace them with the official logo by
editing and re-running `node scripts/generate-pwa-icons.mjs`. After changing `public/sw.js`, bump its
`VERSION` so browsers drop old caches.

## Setup

1. Create a Supabase project for development.
2. `cp .env.example .env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (and `SUPABASE_SERVICE_ROLE_KEY`, server-only).
3. Apply the schema:
   ```
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npm run db:push
   ```
4. In the Supabase dashboard → Authentication:
   - **URL configuration:** Site URL `http://localhost:3000`; add `http://localhost:3000/**` to redirect URLs.
   - **Email templates:** paste `supabase/templates/confirmation.html` (Confirm signup) and
     `supabase/templates/recovery.html` (Reset password). They link to `/auth/confirm`.
   - **Providers → Email:** keep "Confirm email" on; set minimum password length 8.
5. Optional dev data: run `supabase/seed.sql` in the SQL editor (categories, marked DEV SEED).
6. `npm run dev` and open http://localhost:3000.

### Making the first admin

Roles can't be self-assigned. In the SQL editor (runs as owner):

```sql
insert into public.user_roles (user_id, role)
select id, r::public.app_role from auth.users, unnest(array['admin', 'super_admin']) r
where email = 'you@example.com'
on conflict do nothing;
```

Give `super_admin` only to trusted owners; it is the role that can create other admins.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` | Develop / production build |
| `npm run check` | Lint + typecheck + unit tests |
| `npm test` | Vitest unit tests (`tests/unit`) |
| `npm run test:db` | pgTAP RLS tests (`supabase/tests/database`); needs the local Supabase stack (Docker) |
| `npm run check:bundle` | After `npm run build`: fails if a secret or service-role token is in the browser bundle |
| `npm run test:sql` | Runs all migrations in an in-memory Postgres (PGlite) and checks the access rules as student, teacher, admin and anonymous users; no Docker needed |
| `npm run db:push` | Apply migrations to the linked project |
| `npm run db:types` | Regenerate `src/types/database.ts` from the linked project |

## Rules of the road

- Every schema change is a migration in `supabase/migrations`.
- RLS on every exposed table; UI hiding is never authorization.
- `SUPABASE_SERVICE_ROLE_KEY` and other secrets are server-only (`src/lib/supabase/admin.ts` is `server-only`).
- No invented prices, ratings, testimonials or placement claims; dev seed data is labelled.

## Deploying to Vercel

1. Push this repo to GitHub, then in Vercel: **Add New → Project → Import** the repo (framework: Next.js, defaults are fine).
2. Use a **separate Supabase project for production** (spec section 16) and run `npm run db:push` against it.
3. Vercel → Settings → Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` – Production + Preview
   - `SUPABASE_SERVICE_ROLE_KEY` – mark **Sensitive**; never prefix with `NEXT_PUBLIC_`
   - `NEXT_PUBLIC_SITE_URL` – your production URL (e.g. `https://academy.tekzow.com`). If unset, the app
     falls back to Vercel's production domain.
   Redeploy after changing variables (`NEXT_PUBLIC_*` values are baked in at build time).
4. Supabase (production project) → Authentication → URL configuration:
   - Site URL = production URL (the email templates use it for `/auth/confirm` links)
   - Redirect URLs: `https://<your-domain>/**` and, for previews, `https://*-<team-slug>.vercel.app/**`
5. Paste the email templates from `supabase/templates/` into the production project, and set up
   custom SMTP before launch (Supabase's built-in mailer is heavily rate-limited).
