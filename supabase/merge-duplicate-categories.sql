BEGIN;
LOCK TABLE public.categories IN SHARE ROW EXCLUSIVE MODE;
LOCK TABLE public.listings IN SHARE ROW EXCLUSIVE MODE;
CREATE TEMP TABLE merk_aliases(old_name text, target_name text) ON COMMIT DROP;
INSERT INTO merk_aliases VALUES
('Phones & Tablets','Phones & Tablets'),
('Tablet','Phones & Tablets'),
('Tablets','Phones & Tablets'),
('Mobile Phones','Phones & Tablets'),
('Mobile Phone','Phones & Tablets'),
('Phones','Phones & Tablets'),
('Phones and Tablets','Phones & Tablets'),
('Mobile Phones & Tablets','Phones & Tablets'),
('Computers & Laptops','Computers & Laptops'),
('Laptop','Computers & Laptops'),
('Laptops','Computers & Laptops'),
('Computers and Laptops','Computers & Laptops'),
('Equipment & Machinery','Equipment & Machinery'),
('Equipment','Equipment & Machinery'),
('Equipments','Equipment & Machinery'),
('Equipment and Machinery','Equipment & Machinery'),
('Other Equipment & Machinery','Equipment & Machinery'),
('Industrial Machinery','Equipment & Machinery'),
('Heavy Machinery','Equipment & Machinery'),
('Manufacturing Equipment','Equipment & Machinery'),
('Water Pumps & Compressors','Equipment & Machinery'),
('Generators & Power Equipment','Generators & Power Equipment'),
('Generators','Generators & Power Equipment'),
('Generator','Generators & Power Equipment'),
('Generators and Equipment','Generators & Power Equipment'),
('Generators & Equipment','Generators & Power Equipment'),
('Power Generators','Generators & Power Equipment'),
('Inverters, UPS & Power Equipment','Generators & Power Equipment'),
('Solar Energy Equipment','Generators & Power Equipment'),
('Workshop & Welding Equipment','Workshop & Welding Equipment'),
('Workshop Equipment','Workshop & Welding Equipment'),
('Welding Equipment','Workshop & Welding Equipment'),
('Workshop and Welding Equipment','Workshop & Welding Equipment'),
('Sound & Studio Equipment','Sound & Studio Equipment'),
('Sound Systems & Speakers','Sound & Studio Equipment'),
('DJ & Studio Equipment','Sound & Studio Equipment'),
('Public Address Systems','Sound & Studio Equipment'),
('Event & Lighting Equipment','Sound & Studio Equipment'),
('Services & Repairs','Services & Repairs'),
('Services','Services & Repairs'),
('Vehicles','Vehicles'),
('Vehicle','Vehicles'),
('Property','Property'),
('Properties','Property');
INSERT INTO public.categories(name,slug,is_active,sort_order)
SELECT a.target_name,regexp_replace(lower(a.target_name),'[^a-z0-9]+','-','g'),true,min(c.sort_order)
FROM merk_aliases a JOIN public.categories c ON lower(trim(c.name))=lower(a.old_name)
WHERE NOT EXISTS (SELECT 1 FROM public.categories t WHERE t.name=a.target_name)
GROUP BY a.target_name;
CREATE TEMP TABLE merk_category_moves ON COMMIT DROP AS
SELECT c.id AS old_id,t.id AS new_id FROM public.categories c JOIN merk_aliases a ON lower(trim(c.name))=lower(a.old_name) JOIN public.categories t ON t.name=a.target_name WHERE c.id<>t.id;
UPDATE public.listings l SET category_id=m.new_id FROM merk_category_moves m WHERE l.category_id=m.old_id;
UPDATE public.categories SET is_active=true WHERE id IN (SELECT new_id FROM merk_category_moves);
UPDATE public.categories SET is_active=false WHERE id IN (SELECT old_id FROM merk_category_moves);
COMMIT;
SELECT name,slug,sort_order FROM public.categories WHERE is_active ORDER BY sort_order,name;
