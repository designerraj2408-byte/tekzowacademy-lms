# Tekzow Academy LMS – launch checklist

What the code already does is marked **done**. Everything else needs an owner decision
or a dashboard setting. Spec refs: sections 13, 16, 19.

## Security

- [x] Row Level Security on every table, with database tests (`npm run test:sql`: student, teacher,
      admin, anonymous and cross-user cases)
- [x] Roles granted only by trusted code; admin roles only by a super admin; audit log of privileged changes
- [x] Security headers: CSP, HSTS, frame blocking, nosniff, referrer and permissions policy
      (`src/lib/security-headers.ts`)
- [x] Rate limits on login, sign-up, forgot and reset password (per IP and per email; hashed keys)
- [x] Browser bundle scanned for secrets: `npm run build && npm run check:bundle`
- [ ] Rotate every secret that was ever pasted into a chat or shared: database password, JWT secret,
      `sb_secret_…` key and service-role key (Supabase → Project Settings → API / Database)
- [ ] Supabase → Authentication: confirm email on, minimum password length 8, enable leaked-password
      protection, review the built-in auth rate limits
- [ ] Supabase → Advisors: run the Security and Performance advisors and fix any warnings
- [ ] GitHub: protect `main` (require pull requests and the CI check to pass)

## Production setup

- [ ] Separate Supabase projects for development and production; apply every file in
      `supabase/migrations` in order
- [ ] Vercel production environment variables: `NEXT_PUBLIC_SUPABASE_URL`,
      `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Sensitive), `NEXT_PUBLIC_SITE_URL`
- [ ] Custom domain with HTTPS; set it as Site URL and redirect URL in Supabase Auth
- [ ] Custom SMTP for auth emails, with SPF, DKIM and DMARC on the sending domain
- [ ] Database backups: Supabase Pro plan for daily backups (point-in-time recovery if needed);
      the free plan has no downloadable backups
- [ ] Storage limits reviewed for `course-resources` and `assignment-submissions`

## Monitoring

- [x] Server errors logged as JSON lines (`src/instrumentation.ts`, `src/lib/log.ts`) and visible in
      Vercel → Logs; error pages show a reference code that matches the log
- [x] Health check at `/api/health` (200 when the app and database answer, 503 otherwise)
- [ ] Uptime monitor (e.g. UptimeRobot or Better Stack) pointed at `/api/health`
- [ ] Optional: error-monitoring service (e.g. Sentry) or a Vercel log drain, with alerts
- [ ] Supabase database usage alerts (disk, connections)

## Content and policies (owner decisions)

- [ ] Privacy policy, terms of use and refund policy pages (approved text; not written by the developer)
- [ ] Cookie/consent notice if analytics or marketing tools are added
- [ ] Real course catalogue: prices, durations, instructors, thumbnails; remove the test course
- [ ] Brand assets: logo files and favicon
- [ ] Support owner and contact address

## Still to build

- [ ] Phase 5 payments: Razorpay checkout, verified webhooks, orders, coupons, refunds
      (needs Razorpay keys and a refund policy)
- [ ] Certificates (issue on completion, verification page)
- [ ] Email notifications (needs an email provider)
- [ ] Live class reminders (needs a scheduled job)
- [ ] End-to-end browser tests for the full journey once payments exist
