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
