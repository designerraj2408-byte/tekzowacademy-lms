-- DEVELOPMENT SEED DATA ONLY. Do not run against production.
-- Categories are the *suggested* Tekzow Academy categories from spec 4.1,
-- pending business confirmation. No prices, ratings or claims are seeded.

insert into public.categories (name, slug, description, sort_order) values
  ('Full Stack Development', 'full-stack-development', '[DEV SEED] Placeholder description.', 10),
  ('Digital Marketing',      'digital-marketing',      '[DEV SEED] Placeholder description.', 20),
  ('Graphic Design',         'graphic-design',         '[DEV SEED] Placeholder description.', 30),
  ('UI/UX Design',           'ui-ux-design',           '[DEV SEED] Placeholder description.', 40),
  ('3D Design',              '3d-design',              '[DEV SEED] Placeholder description.', 50),
  ('VFX',                    'vfx',                    '[DEV SEED] Placeholder description.', 60),
  ('Game Development',       'game-development',       '[DEV SEED] Placeholder description.', 70),
  ('Ethical Hacking',        'ethical-hacking',        '[DEV SEED] Placeholder description.', 80)
on conflict (slug) do nothing;

-- [DEV SEED] Placeholder courses so the catalogue can be reviewed locally.
-- No prices, ratings or outcomes claims: pricing is left unset on purpose.
insert into public.courses (category_id, title, slug, short_description, description, level, format, status, outcomes, prerequisites)
select c.id, v.title, v.slug, '[DEV SEED] Placeholder summary.', '[DEV SEED] Placeholder description.',
       v.level::public.course_level, v.format::public.course_format, 'published',
       array['[DEV SEED] Outcome one', '[DEV SEED] Outcome two'], array['[DEV SEED] None']
from (values
  ('full-stack-development', '[DEV] Full Stack Web Development', 'dev-full-stack-web-development', 'beginner', 'hybrid'),
  ('ui-ux-design',           '[DEV] UI/UX Design Foundations',   'dev-ui-ux-design-foundations',   'beginner', 'self_paced'),
  ('ethical-hacking',        '[DEV] Ethical Hacking Professional','dev-ethical-hacking-professional','professional', 'live')
) as v(category_slug, title, slug, level, format)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;
