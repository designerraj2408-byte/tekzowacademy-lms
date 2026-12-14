# Tekzow Academy LMS

Next.js (App Router, TypeScript strict) + Supabase (Postgres, Auth, Storage, RLS).
Built in phases from the Tekzow Academy LMS Development Specification v1.0.

## Status: Phase 1 – Foundation

- Next.js 16 app (Cache Components on), Tailwind v4, shadcn/ui (Base UI), Tekzow brand tokens
- Supabase browser/server/service-role clients, session-refresh `src/proxy.ts`
- Migration: `profiles`, `user_roles`, `categories`, role helpers, signup trigger, RLS
- Auth: register, email confirmation, login, forgot/reset password, sign out
- Role routing: `/dashboard` → highest-role home; `/student`, `/teacher`, `/admin` guarded server-side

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
select id, 'admin' from auth.users where email = 'you@example.com';
```

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` / `build` | Develop / production build |
| `npm run check` | Lint + typecheck + unit tests |
| `npm test` | Vitest unit tests (`tests/unit`) |
| `npm run test:db` | pgTAP RLS tests (`supabase/tests/database`); needs the local Supabase stack (Docker) |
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
