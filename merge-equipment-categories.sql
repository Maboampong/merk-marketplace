BEGIN;
CREATE TEMP TABLE merk_merge(old_name text, new_name text) ON COMMIT DROP;
INSERT INTO merk_merge VALUES
('Water Pumps & Compressors', 'Equipment & Machinery'),
('Other Equipment & Machinery', 'Equipment & Machinery'),
('Industrial Machinery', 'Equipment & Machinery'),
('Heavy Machinery', 'Equipment & Machinery'),
('Manufacturing Equipment', 'Equipment & Machinery'),
('Power Generators', 'Generators & Power Equipment'),
('Inverters, UPS & Power Equipment', 'Generators & Power Equipment'),
('Solar Energy Equipment', 'Generators & Power Equipment'),
('Sound Systems & Speakers', 'Sound & Studio Equipment'),
('DJ & Studio Equipment', 'Sound & Studio Equipment'),
('Public Address Systems', 'Sound & Studio Equipment'),
('Event & Lighting Equipment', 'Sound & Studio Equipment'),
('Workshop Equipment', 'Workshop & Welding Equipment'),
('Welding Equipment', 'Workshop & Welding Equipment'),
('Printing Equipment', 'Business & Industry'),
('Commercial Refrigeration', 'Business & Industry'),
('Catering & Restaurant Equipment', 'Business & Industry'),
('Laboratory Equipment', 'Business & Industry');
INSERT INTO public.categories(name,slug,is_active,sort_order) SELECT 'Equipment & Machinery', 'equipment-machinery', true, 100 WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE name='Equipment & Machinery');
INSERT INTO public.categories(name,slug,is_active,sort_order) SELECT 'Generators & Power Equipment', 'generators-power-equipment', true, 100 WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE name='Generators & Power Equipment');
INSERT INTO public.categories(name,slug,is_active,sort_order) SELECT 'Sound & Studio Equipment', 'sound-studio-equipment', true, 100 WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE name='Sound & Studio Equipment');
INSERT INTO public.categories(name,slug,is_active,sort_order) SELECT 'Workshop & Welding Equipment', 'workshop-welding-equipment', true, 100 WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE name='Workshop & Welding Equipment');
INSERT INTO public.categories(name,slug,is_active,sort_order) SELECT 'Safety Equipment', 'safety-equipment', true, 100 WHERE NOT EXISTS (SELECT 1 FROM public.categories WHERE name='Safety Equipment');
DO $$ BEGIN
IF EXISTS (SELECT 1 FROM merk_merge m WHERE NOT EXISTS (SELECT 1 FROM public.categories c WHERE c.name=m.new_name)) THEN RAISE EXCEPTION 'Missing target category'; END IF;
END $$;
UPDATE public.listings l SET category_id=t.id FROM merk_merge m JOIN public.categories s ON s.name=m.old_name JOIN public.categories t ON t.name=m.new_name WHERE l.category_id=s.id;
UPDATE public.categories c SET is_active=false FROM merk_merge m WHERE c.name=m.old_name;
UPDATE public.categories SET is_active=true WHERE name IN ('Equipment & Machinery','Generators & Power Equipment','Sound & Studio Equipment','Workshop & Welding Equipment','Safety Equipment','Business & Industry');
WITH ranked AS (SELECT id, row_number() OVER (ORDER BY CASE WHEN name='Other' THEN 100000 WHEN name IN ('Equipment & Machinery','Generators & Power Equipment','Sound & Studio Equipment','Workshop & Welding Equipment','Safety Equipment') THEN (SELECT sort_order FROM public.categories WHERE name='Business & Industry' LIMIT 1)*10+1 ELSE sort_order*10 END, name) AS n FROM public.categories WHERE is_active) UPDATE public.categories c SET sort_order=r.n FROM ranked r WHERE c.id=r.id;
COMMIT;
SELECT name,sort_order FROM public.categories WHERE is_active ORDER BY sort_order;
