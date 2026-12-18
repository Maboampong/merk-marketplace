-- Add categories without modifying existing listings.
BEGIN;
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Equipment & Machinery', 'equipment-machinery', true, 43
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Equipment & Machinery') OR slug = 'equipment-machinery');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Power Generators', 'power-generators', true, 44
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Power Generators') OR slug = 'power-generators');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Sound Systems & Speakers', 'sound-systems-speakers', true, 45
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Sound Systems & Speakers') OR slug = 'sound-systems-speakers');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'DJ & Studio Equipment', 'dj-studio-equipment', true, 46
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('DJ & Studio Equipment') OR slug = 'dj-studio-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Public Address Systems', 'public-address-systems', true, 47
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Public Address Systems') OR slug = 'public-address-systems');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Inverters, UPS & Power Equipment', 'inverters-ups-power-equipment', true, 48
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Inverters, UPS & Power Equipment') OR slug = 'inverters-ups-power-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Solar Energy Equipment', 'solar-energy-equipment', true, 49
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Solar Energy Equipment') OR slug = 'solar-energy-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Industrial Machinery', 'industrial-machinery', true, 50
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Industrial Machinery') OR slug = 'industrial-machinery');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Workshop Equipment', 'workshop-equipment', true, 51
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Workshop Equipment') OR slug = 'workshop-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Welding Equipment', 'welding-equipment', true, 52
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Welding Equipment') OR slug = 'welding-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Water Pumps & Compressors', 'water-pumps-compressors', true, 53
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Water Pumps & Compressors') OR slug = 'water-pumps-compressors');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Heavy Machinery', 'heavy-machinery', true, 54
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Heavy Machinery') OR slug = 'heavy-machinery');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Event & Lighting Equipment', 'event-lighting-equipment', true, 55
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Event & Lighting Equipment') OR slug = 'event-lighting-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Safety Equipment', 'safety-equipment', true, 56
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Safety Equipment') OR slug = 'safety-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Manufacturing Equipment', 'manufacturing-equipment', true, 57
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Manufacturing Equipment') OR slug = 'manufacturing-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Printing Equipment', 'printing-equipment', true, 58
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Printing Equipment') OR slug = 'printing-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Commercial Refrigeration', 'commercial-refrigeration', true, 59
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Commercial Refrigeration') OR slug = 'commercial-refrigeration');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Catering & Restaurant Equipment', 'catering-restaurant-equipment', true, 60
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Catering & Restaurant Equipment') OR slug = 'catering-restaurant-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Laboratory Equipment', 'laboratory-equipment', true, 61
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Laboratory Equipment') OR slug = 'laboratory-equipment');
INSERT INTO public.categories (name, slug, is_active, sort_order)
SELECT 'Other Equipment & Machinery', 'other-equipment-machinery', true, 62
WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE lower(name) = lower('Other Equipment & Machinery') OR slug = 'other-equipment-machinery');
COMMIT;
SELECT name, slug, is_active FROM public.categories WHERE slug = 'equipment-machinery';
