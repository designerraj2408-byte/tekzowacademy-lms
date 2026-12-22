-- Completes the platform: payments (orders, Razorpay, coupons, refunds),
-- certificates, course ratings, lesson discussions, support tickets,
-- contact messages, site settings, live-class reminders and admin metrics.
--
-- Money is stored in minor units (paise). Every payment-side write goes
-- through SECURITY DEFINER functions that only service_role may execute:
-- the server calls them after verifying the user and Razorpay's signature.

-- ===========================================================================
-- Site settings (contact details, policy texts, feature flags)
-- ===========================================================================
create table public.site_settings (
  key         text primary key check (key ~ '^[a-z][a-z0-9_]{1,63}$'),
  value       jsonb not null,
  is_public   boolean not null default true,
  updated_at  timestamptz not null default now(),
  updated_by  uuid references public.profiles (id) on delete set null
);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon, authenticated;
create policy "site_settings: public read" on public.site_settings for select to anon using (is_public);
create policy "site_settings: signed-in read" on public.site_settings for select to authenticated
  using (is_public or (select public.is_admin()));

create or replace function public.admin_set_setting(_key text, _value jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change settings' using errcode = '42501';
  end if;
  update public.site_settings set value = _value, updated_at = now(), updated_by = auth.uid() where key = _key;
  if not found then
    raise exception 'Unknown setting' using errcode = '22023';
  end if;
  perform public.audit_write('settings.update', 'site_settings', null, jsonb_build_object('key', _key));
end;
$$;
revoke execute on function public.admin_set_setting(text, jsonb) from public, anon;
grant execute on function public.admin_set_setting(text, jsonb) to authenticated;

insert into public.site_settings (key, value) values
  ('contact', jsonb_build_object(
     'phone', '+91 63628 50853', 'email', 'info@tekzowacademy.com',
     'address', 'Electronic City, Bengaluru, Karnataka 560100', 'whatsapp', '916362850853')),
  ('policy_privacy', to_jsonb('Tekzow Academy collects the information you give us (name, email, phone) and your learning activity so we can provide courses, track progress, issue certificates and support you. Payments are processed by Razorpay; we never store card or bank details. We do not sell your data. You can ask us to correct or delete your data by writing to info@tekzowacademy.com.'::text)),
  ('policy_terms', to_jsonb('By creating an account you agree to use Tekzow Academy for your own learning, keep your login private and not share, record or redistribute course content. Course access lasts for the period shown at purchase. We may suspend accounts that misuse the platform. Certificates are issued when all required lessons are completed.'::text)),
  ('policy_refund', to_jsonb('Refund requests are reviewed by our team. Write to info@tekzowacademy.com with your order number. Approved refunds are returned to the original payment method through Razorpay, and course access ends when a refund is processed.'::text)),
  ('payments', jsonb_build_object('enabled', true, 'gst_note', ''));

-- ===========================================================================
-- Contact messages (public form; written by the server with service role)
-- ===========================================================================
create table public.contact_messages (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 2 and 120),
  email       text not null check (char_length(email) between 3 and 254),
  phone       text check (phone is null or char_length(phone) <= 30),
  subject     text not null default '' check (char_length(subject) <= 200),
  message     text not null check (char_length(message) between 5 and 5000),
  status      text not null default 'new' check (status in ('new', 'read', 'closed')),
  created_at  timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;
grant select, update (status) on public.contact_messages to authenticated;
create policy "contact_messages: admins read" on public.contact_messages for select to authenticated using ((select public.is_admin()));
create policy "contact_messages: admins update" on public.contact_messages for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- Coupons
-- ===========================================================================
create table public.coupons (
  id                uuid primary key default gen_random_uuid(),
  code              text not null unique check (code ~ '^[A-Z0-9_-]{3,32}$'),
  description       text not null default '' check (char_length(description) <= 200),
  discount_type     text not null check (discount_type in ('percent', 'fixed')),
  discount_value    bigint not null check (discount_value > 0),
  max_discount_minor bigint check (max_discount_minor is null or max_discount_minor > 0),
  min_order_minor   bigint not null default 0 check (min_order_minor >= 0),
  course_id         uuid references public.courses (id) on delete cascade,
  starts_at         timestamptz,
  ends_at           timestamptz,
  max_redemptions   integer check (max_redemptions is null or max_redemptions > 0),
  per_user_limit    integer not null default 1 check (per_user_limit > 0),
  is_active         boolean not null default true,
  created_by        uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint coupons_percent_range check (discount_type <> 'percent' or discount_value <= 100),
  constraint coupons_window check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create trigger coupons_set_updated_at before update on public.coupons for each row execute function public.set_updated_at();
alter table public.coupons enable row level security;
revoke all on public.coupons from anon, authenticated;
grant select, insert, update, delete on public.coupons to authenticated;
create policy "coupons: admins all" on public.coupons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- ===========================================================================
-- Orders, items, payments, refunds
-- ===========================================================================
create sequence public.order_number_seq start 1001;

create table public.orders (
  id                 uuid primary key default gen_random_uuid(),
  order_number       text not null unique default ('TZA-' || nextval('public.order_number_seq')),
  student_id         uuid not null references public.profiles (id) on delete restrict,
  status             text not null default 'created'
                     check (status in ('created', 'paid', 'failed', 'cancelled', 'refunded', 'partially_refunded')),
  currency           char(3) not null default 'INR',
  subtotal_minor     bigint not null check (subtotal_minor >= 0),
  discount_minor     bigint not null default 0 check (discount_minor >= 0),
  total_minor        bigint not null check (total_minor >= 0),
  coupon_id          uuid references public.coupons (id) on delete set null,
  provider           text not null default 'razorpay' check (provider in ('razorpay', 'free')),
  provider_order_id  text unique,
  paid_at            timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint orders_total check (total_minor = subtotal_minor - discount_minor)
);
create index orders_student_idx on public.orders (student_id, created_at desc);
create trigger orders_set_updated_at before update on public.orders for each row execute function public.set_updated_at();

create table public.order_items (
  id                uuid primary key default gen_random_uuid(),
  order_id          uuid not null references public.orders (id) on delete cascade,
  course_id         uuid not null references public.courses (id) on delete restrict,
  title             text not null,
  unit_price_minor  bigint not null check (unit_price_minor >= 0),
  access_type       public.access_type not null,
  validity_days     integer
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_course_idx on public.order_items (course_id);

alter table public.enrollments
  add constraint enrollments_order_item_fk foreign key (order_item_id) references public.order_items (id) on delete set null;

create table public.payments (
  id                   uuid primary key default gen_random_uuid(),
  order_id             uuid not null references public.orders (id) on delete restrict,
  provider             text not null default 'razorpay',
  provider_payment_id  text unique,
  status               text not null check (status in ('captured', 'failed')),
  amount_minor         bigint not null check (amount_minor >= 0),
  method               text,
  created_at           timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.refunds (
  id                  uuid primary key default gen_random_uuid(),
  order_id            uuid not null references public.orders (id) on delete restrict,
  amount_minor        bigint not null check (amount_minor > 0),
  reason              text not null default '' check (char_length(reason) <= 500),
  revoke_access       boolean not null default true,
  provider_refund_id  text unique,
  status              text not null default 'processed' check (status in ('pending', 'processed', 'failed')),
  created_by          uuid references public.profiles (id) on delete set null,
  created_at          timestamptz not null default now()
);
create index refunds_order_idx on public.refunds (order_id);

create table public.coupon_redemptions (
  id          uuid primary key default gen_random_uuid(),
  coupon_id   uuid not null references public.coupons (id) on delete cascade,
  order_id    uuid not null unique references public.orders (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index coupon_redemptions_coupon_idx on public.coupon_redemptions (coupon_id, student_id);

create table public.payment_webhook_events (
  event_id     text primary key,
  event        text not null,
  received_at  timestamptz not null default now()
);

alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.refunds enable row level security;
alter table public.coupon_redemptions enable row level security;
alter table public.payment_webhook_events enable row level security;
revoke all on public.orders, public.order_items, public.payments, public.refunds,
              public.coupon_redemptions, public.payment_webhook_events from anon, authenticated;
grant select on public.orders, public.order_items, public.payments, public.refunds to authenticated;

create policy "orders: read own" on public.orders for select to authenticated using (student_id = (select auth.uid()));
create policy "orders: admins read" on public.orders for select to authenticated using ((select public.is_admin()));
create policy "order_items: read own" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.student_id = (select auth.uid())));
create policy "order_items: admins read" on public.order_items for select to authenticated using ((select public.is_admin()));
create policy "payments: read own" on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.student_id = (select auth.uid())));
create policy "payments: admins read" on public.payments for select to authenticated using ((select public.is_admin()));
create policy "refunds: read own" on public.refunds for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.student_id = (select auth.uid())));
create policy "refunds: admins read" on public.refunds for select to authenticated using ((select public.is_admin()));

/** Price + coupon maths for one course. Raises a friendly error when not purchasable. */
create or replace function public.quote_course(_student_id uuid, _course_id uuid, _coupon_code text)
returns table (course_title text, subtotal_minor bigint, discount_minor bigint, total_minor bigint, currency char(3),
               coupon_id uuid, access_type public.access_type, validity_days integer)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  c public.courses;
  p public.course_pricing;
  cp public.coupons;
  price bigint;
  disc bigint := 0;
  used integer;
begin
  select * into c from public.courses where id = _course_id;
  if c.id is null or c.status <> 'published' then
    raise exception 'This course is not available for purchase' using errcode = 'P0001';
  end if;
  select * into p from public.course_pricing where course_id = _course_id and is_active order by created_at desc limit 1;
  if p.id is null then
    raise exception 'This course has no price yet' using errcode = 'P0001';
  end if;
  price := coalesce(p.sale_price_minor, p.price_minor);

  if nullif(trim(coalesce(_coupon_code, '')), '') is not null then
    select * into cp from public.coupons where code = upper(trim(_coupon_code));
    if cp.id is null or not cp.is_active
       or (cp.starts_at is not null and cp.starts_at > now())
       or (cp.ends_at is not null and cp.ends_at <= now())
       or (cp.course_id is not null and cp.course_id <> _course_id) then
      raise exception 'This coupon code is not valid' using errcode = 'P0001';
    end if;
    if price < cp.min_order_minor then
      raise exception 'This coupon needs a higher order value' using errcode = 'P0001';
    end if;
    if cp.max_redemptions is not null then
      select count(*) into used from public.coupon_redemptions where coupon_id = cp.id;
      if used >= cp.max_redemptions then
        raise exception 'This coupon has been fully used' using errcode = 'P0001';
      end if;
    end if;
    select count(*) into used from public.coupon_redemptions where coupon_id = cp.id and student_id = _student_id;
    if used >= cp.per_user_limit then
      raise exception 'You have already used this coupon' using errcode = 'P0001';
    end if;
    disc := case when cp.discount_type = 'percent' then (price * cp.discount_value) / 100 else cp.discount_value end;
    if cp.max_discount_minor is not null then disc := least(disc, cp.max_discount_minor); end if;
    disc := least(disc, price);
  end if;

  return query select c.title, price, disc, price - disc, p.currency, cp.id, p.access_type, p.validity_days;
end;
$$;
revoke execute on function public.quote_course(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.quote_course(uuid, uuid, text) to service_role;

/** Marks an order paid and enrols the student. Idempotent; amount must match. */
create or replace function public.fulfill_order(_order_id uuid, _provider_payment_id text, _amount_minor bigint, _method text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  it public.order_items;
  existing uuid;
begin
  select * into o from public.orders where id = _order_id for update;
  if o.id is null then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if o.status = 'paid' then
    return false;                              -- already fulfilled (webhook + client both report)
  end if;
  if o.status not in ('created', 'failed') then
    raise exception 'Order cannot be paid in status %', o.status using errcode = 'P0001';
  end if;
  if _amount_minor <> o.total_minor then
    raise exception 'Paid amount does not match the order total' using errcode = 'P0001';
  end if;

  update public.orders set status = 'paid', paid_at = now() where id = o.id;
  insert into public.payments (order_id, provider, provider_payment_id, status, amount_minor, method)
  values (o.id, o.provider, _provider_payment_id, 'captured', _amount_minor, _method)
  on conflict (provider_payment_id) do nothing;
  if o.coupon_id is not null then
    insert into public.coupon_redemptions (coupon_id, order_id, student_id) values (o.coupon_id, o.id, o.student_id)
    on conflict (order_id) do nothing;
  end if;

  for it in select * from public.order_items where order_id = o.id loop
    select id into existing from public.enrollments
     where student_id = o.student_id and course_id = it.course_id and status = 'active';
    if existing is not null then
      update public.enrollments
         set expires_at = case when it.access_type = 'lifetime' then null
                               else greatest(coalesce(expires_at, now()), now()) + make_interval(days => it.validity_days) end,
             order_item_id = it.id, source = 'purchase'
       where id = existing;
    else
      insert into public.enrollments (student_id, course_id, status, source, order_item_id, expires_at)
      values (o.student_id, it.course_id, 'active', 'purchase', it.id,
              case when it.access_type = 'fixed_validity' then now() + make_interval(days => it.validity_days) end);
    end if;
  end loop;

  perform public.notify(o.student_id, 'payment_success', 'Payment received',
                        'Order ' || o.order_number || ' is confirmed. Your course is ready.', '/student/plans');
  return true;
end;
$$;
revoke execute on function public.fulfill_order(uuid, text, bigint, text) from public, anon, authenticated;
grant execute on function public.fulfill_order(uuid, text, bigint, text) to service_role;

/** Creates an order. Free (100% coupon) orders are fulfilled straight away. */
create or replace function public.create_course_order(_student_id uuid, _course_id uuid, _coupon_code text)
returns table (order_id uuid, order_number text, total_minor bigint, currency char(3), status text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  q record;
  oid uuid;
  onum text;
begin
  if exists (select 1 from public.enrollments
             where student_id = _student_id and course_id = _course_id and status = 'active'
               and (expires_at is null or expires_at > now())) then
    raise exception 'You are already enrolled in this course' using errcode = 'P0001';
  end if;
  select * into q from public.quote_course(_student_id, _course_id, _coupon_code);

  insert into public.orders (student_id, subtotal_minor, discount_minor, total_minor, currency, coupon_id, provider)
  values (_student_id, q.subtotal_minor, q.discount_minor, q.total_minor, q.currency, q.coupon_id,
          case when q.total_minor = 0 then 'free' else 'razorpay' end)
  returning id, order_number into oid, onum;
  insert into public.order_items (order_id, course_id, title, unit_price_minor, access_type, validity_days)
  values (oid, _course_id, q.course_title, q.subtotal_minor, q.access_type, q.validity_days);

  if q.total_minor = 0 then
    perform public.fulfill_order(oid, null, 0, 'coupon');
  end if;
  return query select o.id, o.order_number, o.total_minor, o.currency, o.status from public.orders o where o.id = oid;
end;
$$;
revoke execute on function public.create_course_order(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.create_course_order(uuid, uuid, text) to service_role;

create or replace function public.mark_order_failed(_order_id uuid, _provider_payment_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.orders set status = 'failed' where id = _order_id and status = 'created';
  if _provider_payment_id is not null then
    insert into public.payments (order_id, provider_payment_id, status, amount_minor)
    select id, _provider_payment_id, 'failed', total_minor from public.orders where id = _order_id
    on conflict (provider_payment_id) do nothing;
  end if;
end;
$$;
revoke execute on function public.mark_order_failed(uuid, text) from public, anon, authenticated;
grant execute on function public.mark_order_failed(uuid, text) to service_role;

/** Records a refund already issued at Razorpay (or a manual one). */
create or replace function public.record_refund(_admin_id uuid, _order_id uuid, _amount_minor bigint, _reason text,
                                                _revoke boolean, _provider_refund_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.orders;
  refunded bigint;
begin
  if not exists (select 1 from public.user_roles r join public.profiles p on p.id = r.user_id
                 where r.user_id = _admin_id and r.role in ('admin', 'super_admin') and p.status = 'active') then
    raise exception 'Only admins can refund' using errcode = '42501';
  end if;
  select * into o from public.orders where id = _order_id for update;
  if o.id is null or o.status not in ('paid', 'partially_refunded') then
    raise exception 'Only paid orders can be refunded' using errcode = 'P0001';
  end if;
  select coalesce(sum(amount_minor), 0) into refunded from public.refunds where order_id = o.id and status = 'processed';
  if _amount_minor <= 0 or refunded + _amount_minor > o.total_minor then
    raise exception 'Refund amount exceeds what was paid' using errcode = 'P0001';
  end if;
  insert into public.refunds (order_id, amount_minor, reason, revoke_access, provider_refund_id, created_by)
  values (o.id, _amount_minor, left(coalesce(_reason, ''), 500), _revoke, _provider_refund_id, _admin_id);
  update public.orders
     set status = case when refunded + _amount_minor = o.total_minor then 'refunded' else 'partially_refunded' end
   where id = o.id;
  if _revoke then
    update public.enrollments set status = 'refunded'
     where order_item_id in (select id from public.order_items where order_id = o.id) and status = 'active';
  end if;
  perform public.notify(o.student_id, 'refund', 'Refund processed',
                        'A refund for order ' || o.order_number || ' has been processed.', '/student/plans');
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata_json)
  values (_admin_id, 'order.refund', 'orders', o.id, jsonb_build_object('amount_minor', _amount_minor, 'revoke', _revoke));
end;
$$;
revoke execute on function public.record_refund(uuid, uuid, bigint, text, boolean, text) from public, anon, authenticated;
grant execute on function public.record_refund(uuid, uuid, bigint, text, boolean, text) to service_role;

-- ===========================================================================
-- Certificates
-- ===========================================================================
create table public.certificates (
  id            uuid primary key default gen_random_uuid(),
  serial        text not null unique default ('TZA-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10))),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  course_id     uuid not null references public.courses (id) on delete restrict,
  student_name  text not null,
  course_title  text not null,
  issued_at     timestamptz not null default now(),
  revoked_at    timestamptz,
  constraint certificates_one_per_course unique (student_id, course_id)
);
alter table public.certificates enable row level security;
revoke all on public.certificates from anon, authenticated;
grant select on public.certificates to authenticated;
create policy "certificates: read own" on public.certificates for select to authenticated using (student_id = (select auth.uid()));
create policy "certificates: admins read" on public.certificates for select to authenticated using ((select public.is_admin()));

/** Issues (or returns) the caller's certificate once every required lesson is completed. */
create or replace function public.claim_certificate(_course_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  total integer;
  done integer;
  existing text;
  nm text;
  ttl text;
begin
  if uid is null then
    raise exception 'Please log in again' using errcode = '42501';
  end if;
  select serial into existing from public.certificates where student_id = uid and course_id = _course_id and revoked_at is null;
  if existing is not null then
    return existing;
  end if;
  if not exists (select 1 from public.enrollments where student_id = uid and course_id = _course_id
                 and status in ('active', 'expired')) then
    raise exception 'You are not enrolled in this course' using errcode = '42501';
  end if;
  select count(*), count(lp.id) into total, done
    from public.lessons l
    join public.course_sections s on s.id = l.section_id and s.course_id = _course_id and s.is_published
    left join public.lesson_progress lp on lp.lesson_id = l.id and lp.student_id = uid and lp.status = 'completed'
   where l.status = 'published' and l.is_required;
  if total = 0 or done < total then
    raise exception 'Complete all required lessons to get your certificate' using errcode = 'P0001';
  end if;
  select coalesce(nullif(trim(full_name), ''), 'Learner') into nm from public.profiles where id = uid;
  select title into ttl from public.courses where id = _course_id;
  insert into public.certificates (student_id, course_id, student_name, course_title)
  values (uid, _course_id, nm, ttl)
  on conflict (student_id, course_id) do update set revoked_at = null, issued_at = now()
  returning serial into existing;
  perform public.notify(uid, 'certificate', 'Certificate issued', 'Your certificate for ' || ttl || ' is ready.', '/student/certificates');
  return existing;
end;
$$;
revoke execute on function public.claim_certificate(uuid) from public, anon;
grant execute on function public.claim_certificate(uuid) to authenticated;

/** Public verification by serial: only name, course and dates. */
create or replace function public.verify_certificate(_serial text)
returns table (serial text, student_name text, course_title text, issued_at timestamptz, revoked boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.serial, c.student_name, c.course_title, c.issued_at, c.revoked_at is not null
  from public.certificates c where c.serial = upper(trim(_serial));
$$;
revoke execute on function public.verify_certificate(text) from public;
grant execute on function public.verify_certificate(text) to anon, authenticated;

create or replace function public.admin_set_certificate_revoked(_certificate_id uuid, _revoked boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change certificates' using errcode = '42501';
  end if;
  update public.certificates set revoked_at = case when _revoked then now() end where id = _certificate_id;
  perform public.audit_write(case when _revoked then 'certificate.revoke' else 'certificate.restore' end,
                             'certificates', _certificate_id, '{}'::jsonb);
end;
$$;
revoke execute on function public.admin_set_certificate_revoked(uuid, boolean) from public, anon;
grant execute on function public.admin_set_certificate_revoked(uuid, boolean) to authenticated;

-- ===========================================================================
-- Course ratings (student reviews)
-- ===========================================================================
create table public.course_ratings (
  id          uuid primary key default gen_random_uuid(),
  course_id   uuid not null references public.courses (id) on delete cascade,
  student_id  uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating      smallint not null check (rating between 1 and 5),
  body        text not null default '' check (char_length(body) <= 2000),
  is_hidden   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint course_ratings_one_per_student unique (course_id, student_id)
);
create trigger course_ratings_set_updated_at before update on public.course_ratings for each row execute function public.set_updated_at();
alter table public.course_ratings enable row level security;
revoke all on public.course_ratings from anon, authenticated;
grant select on public.course_ratings to anon, authenticated;
grant insert (course_id, rating, body), update (rating, body), delete on public.course_ratings to authenticated;
grant update (is_hidden) on public.course_ratings to authenticated;
create policy "course_ratings: anon read visible" on public.course_ratings for select to anon using (not is_hidden);
create policy "course_ratings: read visible or own" on public.course_ratings for select to authenticated
  using (not is_hidden or student_id = (select auth.uid()) or (select public.is_admin()));
create policy "course_ratings: enrolled insert" on public.course_ratings for insert to authenticated
  with check (student_id = (select auth.uid()) and exists (
    select 1 from public.enrollments e where e.student_id = (select auth.uid()) and e.course_id = course_ratings.course_id
      and e.status in ('active', 'expired')));
create policy "course_ratings: update own" on public.course_ratings for update to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()))
  with check (student_id = (select auth.uid()) or (select public.is_admin()));
create policy "course_ratings: delete own or admin" on public.course_ratings for delete to authenticated
  using (student_id = (select auth.uid()) or (select public.is_admin()));

-- Students may change only rating/body on their own rows; only admins hide.
create or replace function public.course_ratings_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_hidden is distinct from old.is_hidden and not public.is_admin() then
    raise exception 'Only admins can hide reviews' using errcode = '42501';
  end if;
  if (new.rating is distinct from old.rating or new.body is distinct from old.body)
     and old.student_id is distinct from auth.uid() then
    raise exception 'You can only edit your own review' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger course_ratings_guard before update on public.course_ratings for each row execute function public.course_ratings_guard();

create or replace function public.get_course_ratings(_course_id uuid, _limit integer default 20)
returns table (id uuid, rating smallint, body text, reviewer text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select r.id, r.rating, r.body, coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Learner'), r.created_at
  from public.course_ratings r join public.profiles p on p.id = r.student_id
  where r.course_id = _course_id and not r.is_hidden and public.is_course_published(_course_id)
  order by r.created_at desc limit least(greatest(_limit, 1), 100);
$$;
grant execute on function public.get_course_ratings(uuid, integer) to anon, authenticated;

create or replace function public.get_course_rating_summary(_course_id uuid)
returns table (average numeric, total integer)
language sql
stable
security definer
set search_path = ''
as $$
  select round(avg(rating)::numeric, 1), count(*)::integer
  from public.course_ratings where course_id = _course_id and not is_hidden;
$$;
grant execute on function public.get_course_rating_summary(uuid) to anon, authenticated;

-- ===========================================================================
-- Lesson discussions
-- ===========================================================================
create table public.lesson_comments (
  id          uuid primary key default gen_random_uuid(),
  lesson_id   uuid not null references public.lessons (id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  parent_id   uuid references public.lesson_comments (id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 1 and 4000),
  created_at  timestamptz not null default now()
);
create index lesson_comments_lesson_idx on public.lesson_comments (lesson_id, created_at);
alter table public.lesson_comments enable row level security;
revoke all on public.lesson_comments from anon, authenticated;
grant select, delete on public.lesson_comments to authenticated;
grant insert (lesson_id, parent_id, body) on public.lesson_comments to authenticated;

create or replace function public.can_discuss_lesson(_lesson_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
      or public.is_course_instructor(public.lesson_course_id(_lesson_id))
      or public.has_active_enrollment(public.lesson_course_id(_lesson_id));
$$;
revoke execute on function public.can_discuss_lesson(uuid) from public, anon;
grant execute on function public.can_discuss_lesson(uuid) to authenticated;

create policy "lesson_comments: participants read" on public.lesson_comments for select to authenticated
  using (public.can_discuss_lesson(lesson_id));
create policy "lesson_comments: participants post" on public.lesson_comments for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_discuss_lesson(lesson_id)
              and (parent_id is null or exists (select 1 from public.lesson_comments p
                                                where p.id = lesson_comments.parent_id and p.lesson_id = lesson_comments.lesson_id and p.parent_id is null)));
create policy "lesson_comments: delete own or moderators" on public.lesson_comments for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin())
         or public.is_course_instructor(public.lesson_course_id(lesson_id)));

create or replace function public.get_lesson_comments(_lesson_id uuid)
returns table (id uuid, parent_id uuid, body text, author_id uuid, author_name text, is_instructor boolean, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.parent_id, c.body, c.author_id,
         coalesce(nullif(trim(p.full_name), ''), 'Learner'),
         exists (select 1 from public.course_instructors ci
                 where ci.course_id = public.lesson_course_id(c.lesson_id) and ci.instructor_id = c.author_id),
         c.created_at
  from public.lesson_comments c join public.profiles p on p.id = c.author_id
  where c.lesson_id = _lesson_id and public.can_discuss_lesson(_lesson_id)
  order by c.created_at;
$$;
revoke execute on function public.get_lesson_comments(uuid) from public, anon;
grant execute on function public.get_lesson_comments(uuid) to authenticated;

create or replace function public.lesson_comments_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cid uuid := public.lesson_course_id(new.lesson_id);
  url text := '/student/learn/' || cid || '/' || new.lesson_id;
  parent_author uuid;
  r record;
begin
  if new.parent_id is null then
    for r in select instructor_id from public.course_instructors where course_id = cid and instructor_id <> new.author_id loop
      perform public.notify(r.instructor_id, 'discussion', 'New question in your course', left(new.body, 200), url);
    end loop;
  else
    select author_id into parent_author from public.lesson_comments where id = new.parent_id;
    if parent_author is not null and parent_author <> new.author_id then
      perform public.notify(parent_author, 'discussion', 'New reply to your question', left(new.body, 200), url);
    end if;
  end if;
  return new;
end;
$$;
create trigger lesson_comments_notify after insert on public.lesson_comments for each row execute function public.lesson_comments_notify();

-- ===========================================================================
-- Support tickets
-- ===========================================================================
create sequence public.ticket_number_seq start 1001;
create table public.support_tickets (
  id               uuid primary key default gen_random_uuid(),
  ticket_number    integer not null unique default nextval('public.ticket_number_seq'),
  user_id          uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  subject          text not null check (char_length(subject) between 3 and 160),
  category         text not null default 'general' check (category in ('general', 'course', 'payment', 'technical', 'certificate')),
  status           text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index support_tickets_user_idx on public.support_tickets (user_id, updated_at desc);
create trigger support_tickets_set_updated_at before update on public.support_tickets for each row execute function public.set_updated_at();

create table public.support_messages (
  id          uuid primary key default gen_random_uuid(),
  ticket_id   uuid not null references public.support_tickets (id) on delete cascade,
  author_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body        text not null check (char_length(trim(body)) between 1 and 5000),
  is_staff    boolean not null default false,
  created_at  timestamptz not null default now()
);
create index support_messages_ticket_idx on public.support_messages (ticket_id, created_at);

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
revoke all on public.support_tickets, public.support_messages from anon, authenticated;
grant select on public.support_tickets, public.support_messages to authenticated;
grant insert (subject, category) on public.support_tickets to authenticated;
grant update (status) on public.support_tickets to authenticated;
grant insert (ticket_id, body) on public.support_messages to authenticated;

create policy "support_tickets: read own or admin" on public.support_tickets for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "support_tickets: create own" on public.support_tickets for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "support_tickets: update own or admin" on public.support_tickets for update to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()))
  with check (user_id = (select auth.uid()) or (select public.is_admin()));
create policy "support_messages: read own or admin" on public.support_messages for select to authenticated
  using (exists (select 1 from public.support_tickets t where t.id = ticket_id
                 and (t.user_id = (select auth.uid()) or (select public.is_admin()))));
create policy "support_messages: post own or admin" on public.support_messages for insert to authenticated
  with check (author_id = (select auth.uid()) and exists (
    select 1 from public.support_tickets t where t.id = ticket_id
      and (t.user_id = (select auth.uid()) or (select public.is_admin()))));

create or replace function public.support_messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  t public.support_tickets;
  staff boolean := public.is_admin() and not exists (select 1 from public.support_tickets where id = new.ticket_id and user_id = new.author_id);
  r record;
begin
  update public.support_messages set is_staff = staff where id = new.id;
  select * into t from public.support_tickets where id = new.ticket_id;
  if staff then
    update public.support_tickets set status = 'answered' where id = t.id;
    perform public.notify(t.user_id, 'support', 'Support replied to ticket #' || t.ticket_number, left(new.body, 200),
                          '/student/support/' || t.id);
  else
    update public.support_tickets set status = 'open' where id = t.id;
    for r in select distinct ur.user_id from public.user_roles ur where ur.role in ('admin', 'super_admin') loop
      perform public.notify(r.user_id, 'support', 'Ticket #' || t.ticket_number || ': ' || t.subject, left(new.body, 200),
                            '/admin/support/' || t.id);
    end loop;
  end if;
  return null;
end;
$$;
create trigger support_messages_after_insert after insert on public.support_messages for each row execute function public.support_messages_after_insert();

-- ===========================================================================
-- Live-class reminders (run by /api/cron/live-reminders)
-- ===========================================================================
alter table public.live_classes add column reminder_sent_at timestamptz;

create or replace function public.send_live_class_reminders(_within_minutes integer default 60)
returns table (live_class_id uuid, title text, starts_at timestamptz, meeting_url text, student_id uuid)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  lc public.live_classes;
  r record;
begin
  for lc in
    select * from public.live_classes
     where status = 'scheduled' and reminder_sent_at is null
       and starts_at > now() and starts_at <= now() + make_interval(mins => least(greatest(_within_minutes, 5), 1440))
     for update skip locked
  loop
    update public.live_classes set reminder_sent_at = now() where id = lc.id;
    for r in select e.student_id from public.enrollments e
              where e.course_id = lc.course_id and e.status = 'active' and (e.expires_at is null or e.expires_at > now())
    loop
      perform public.notify(r.student_id, 'live_class_reminder', 'Starting soon: ' || lc.title,
                            'Your live class starts at ' || to_char(lc.starts_at at time zone lc.timezone, 'HH12:MI AM') ||
                            ' (' || lc.timezone || ').', '/student/live-classes');
      live_class_id := lc.id; title := lc.title; starts_at := lc.starts_at; meeting_url := lc.meeting_url; student_id := r.student_id;
      return next;
    end loop;
  end loop;
end;
$$;
revoke execute on function public.send_live_class_reminders(integer) from public, anon, authenticated;
grant execute on function public.send_live_class_reminders(integer) to service_role;

-- ===========================================================================
-- Admin metrics for dashboard charts
-- ===========================================================================
create or replace function public.admin_daily_metrics(_days integer default 30)
returns table (day date, new_users integer, enrollments integer, revenue_minor bigint)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only admins can view metrics' using errcode = '42501';
  end if;
  return query
  with days as (
    select generate_series((now() at time zone 'Asia/Kolkata')::date - (least(greatest(_days, 7), 365) - 1),
                           (now() at time zone 'Asia/Kolkata')::date, interval '1 day')::date as d
  )
  select d,
         (select count(*)::integer from public.profiles p where (p.created_at at time zone 'Asia/Kolkata')::date = d),
         (select count(*)::integer from public.enrollments e where (e.enrolled_at at time zone 'Asia/Kolkata')::date = d),
         (select coalesce(sum(o.total_minor), 0)::bigint from public.orders o
           where o.status in ('paid', 'partially_refunded') and (o.paid_at at time zone 'Asia/Kolkata')::date = d)
  from days order by d;
end;
$$;
revoke execute on function public.admin_daily_metrics(integer) from public, anon;
grant execute on function public.admin_daily_metrics(integer) to authenticated;

-- Audit coupon changes alongside the other admin tables.
create or replace function public.audit_coupons()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.audit_write('coupon.' || lower(tg_op), 'coupons', coalesce(new.id, old.id),
                             jsonb_build_object('code', coalesce(new.code, old.code)));
  return null;
end;
$$;
create trigger audit_coupons after insert or update or delete on public.coupons for each row execute function public.audit_coupons();

-- The server (service_role) writes orders, payments and contact messages.
grant select, insert, update, delete on public.orders, public.order_items, public.payments, public.refunds,
  public.coupon_redemptions, public.payment_webhook_events, public.contact_messages to service_role;
grant usage, select on sequence public.order_number_seq, public.ticket_number_seq to service_role;
