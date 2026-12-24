@AGENTS.md

# Tekzow Academy LMS – project rules

Source of truth: Tekzow Academy LMS Development Specification v1.0 (14 Dec 2026).

- Build phase by phase: foundation → public site → student LMS → assessments → payments → teacher → admin → hardening. Don't start the next phase until the current one's acceptance criteria pass.
- Before a feature, list files to change and acceptance criteria. After a phase run `npm run check` and `npm run build`; report changed files, migrations, env vars and open decisions.
- Schema changes only via `supabase/migrations`. RLS on every exposed table with pgTAP tests in `supabase/tests/database`.
- Server-side authorization for every privileged action (`src/lib/auth/session.ts`); validate all input with Zod on the server.
- Never expose service-role keys, payment/video secrets or quiz answers to the browser.
- Next.js 16 with Cache Components: request-time reads (cookies, session, searchParams) must sit inside `<Suspense>`. Middleware is `src/proxy.ts`.
- shadcn/ui here is the Base UI flavour: use `render={...}` instead of `asChild`; `cn` comes from the `cn` package.
- Don't invent prices, durations, ratings, testimonials or placement claims; label dev seed data.
- Brand: navy #071546, deep navy #04103F, bright blue #0A6CFF (buttons fade #0A5CF5 → #0090FF), light #EAF4FF, canvas #F6FAFF (tokens in `src/app/globals.css`). Reuse `PageHero`, `section-parts` and `PageBanner` for new pages.
