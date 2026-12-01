CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');
CREATE TABLE public.profiles (id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, first_name text NOT NULL DEFAULT '', last_name text NOT NULL DEFAULT '', phone text NOT NULL DEFAULT '', account_type text NOT NULL DEFAULT 'individual' CHECK (account_type IN ('individual','company')), company_name text NOT NULL DEFAULT '', company_id text NOT NULL DEFAULT '', address text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,UPDATE ON public.profiles TO authenticated; GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY profile_read ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY profile_update ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, role public.app_role NOT NULL DEFAULT 'user', UNIQUE(user_id,role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE FUNCTION public.has_role(_user_id uuid,_role public.app_role) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
REVOKE ALL ON FUNCTION public.has_role(uuid,public.app_role) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.has_role(uuid,public.app_role) TO authenticated,service_role;
CREATE FUNCTION public.create_customer_profile() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN INSERT INTO public.profiles(id,first_name,last_name,phone) VALUES(NEW.id,COALESCE(NEW.raw_user_meta_data->>'first_name',''),COALESCE(NEW.raw_user_meta_data->>'last_name',''),COALESCE(NEW.raw_user_meta_data->>'phone','')); INSERT INTO public.user_roles(user_id,role) VALUES(NEW.id,'user'); RETURN NEW; END $$;
CREATE TRIGGER customer_profile_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.create_customer_profile();
CREATE TABLE public.brands (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL UNIQUE);
GRANT SELECT ON public.brands TO anon,authenticated; GRANT ALL ON public.brands TO service_role;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY brands_public ON public.brands FOR SELECT TO anon,authenticated USING (true);
CREATE TABLE public.categories (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), parent_id uuid REFERENCES public.categories(id), slug text NOT NULL UNIQUE, names jsonb NOT NULL, icon text NOT NULL DEFAULT 'box', position integer NOT NULL DEFAULT 0, active boolean NOT NULL DEFAULT true);
GRANT SELECT ON public.categories TO anon,authenticated; GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY category_public ON public.categories FOR SELECT TO anon,authenticated USING (active);
CREATE INDEX categories_parent_idx ON public.categories(parent_id);
CREATE TABLE public.store_products (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), brand_id uuid NOT NULL REFERENCES public.brands(id), category_id uuid NOT NULL REFERENCES public.categories(id), slug text NOT NULL UNIQUE, sku text NOT NULL UNIQUE, model text NOT NULL, price numeric(12,2) NOT NULL CHECK(price>=0), previous_price numeric(12,2), image_url text NOT NULL, available boolean NOT NULL DEFAULT true, featured boolean NOT NULL DEFAULT false, is_preview boolean NOT NULL DEFAULT true, status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','archived')), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.store_products TO anon,authenticated; GRANT ALL ON public.store_products TO service_role;
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY product_public ON public.store_products FOR SELECT TO anon,authenticated USING(status='published');
CREATE INDEX store_products_category_idx ON public.store_products(category_id); CREATE INDEX store_products_brand_idx ON public.store_products(brand_id);
CREATE TABLE public.product_translations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), product_id uuid NOT NULL REFERENCES public.store_products(id) ON DELETE CASCADE, locale text NOT NULL CHECK(locale IN ('ka','en','ru')), title text NOT NULL, description text NOT NULL DEFAULT '', approved boolean NOT NULL DEFAULT false, UNIQUE(product_id,locale));
GRANT SELECT ON public.product_translations TO anon,authenticated; GRANT ALL ON public.product_translations TO service_role;
ALTER TABLE public.product_translations ENABLE ROW LEVEL SECURITY;
CREATE POLICY translation_public ON public.product_translations FOR SELECT TO anon,authenticated USING(EXISTS(SELECT 1 FROM public.store_products p WHERE p.id=product_id AND p.status='published'));
CREATE TABLE public.website_settings (key text PRIMARY KEY, value jsonb NOT NULL, public boolean NOT NULL DEFAULT false);
GRANT SELECT ON public.website_settings TO anon,authenticated; GRANT ALL ON public.website_settings TO service_role;
ALTER TABLE public.website_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_settings ON public.website_settings FOR SELECT TO anon,authenticated USING(public);
INSERT INTO public.brands(id,name) VALUES('10000000-0000-0000-0000-000000000001','Apple');
INSERT INTO public.categories(id,slug,names,icon,position) VALUES
('20000000-0000-0000-0000-000000000001','phones','{"ka":"სმარტფონები","en":"Smartphones","ru":"Смартфоны"}','smartphone',1),
('20000000-0000-0000-0000-000000000002','computers','{"ka":"კომპიუტერები","en":"Computers","ru":"Компьютеры"}','laptop',2),
('20000000-0000-0000-0000-000000000003','tv-audio','{"ka":"TV და აუდიო","en":"TV & audio","ru":"ТВ и аудио"}','headphones',3),
('20000000-0000-0000-0000-000000000004','appliances','{"ka":"საყოფაცხოვრებო ტექნიკა","en":"Home appliances","ru":"Бытовая техника"}','refrigerator',4),
('20000000-0000-0000-0000-000000000005','small-appliances','{"ka":"მცირე ტექნიკა","en":"Small appliances","ru":"Мелкая техника"}','coffee',5),
('20000000-0000-0000-0000-000000000006','gaming','{"ka":"გეიმინგი","en":"Gaming","ru":"Гейминг"}','gamepad',6),
('20000000-0000-0000-0000-000000000007','tablets','{"ka":"ტაბლეტები","en":"Tablets","ru":"Планшеты"}','tablet',7);
INSERT INTO public.store_products(id,brand_id,category_id,slug,sku,model,price,previous_price,image_url,featured,status) VALUES
('30000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','iphone-16','PREVIEW-IP16','iPhone 16',2699,2999,'/__l5e/assets-v1/9b4b6ea0-de55-4d30-9a2d-e9e681b9fdc3/cet-phone.png',true,'published'),
('30000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000002','macbook-pro-14','PREVIEW-MBP14','MacBook Pro 14',5499,5999,'/__l5e/assets-v1/b846781f-95e9-451d-89d4-17911e8fcb8e/cet-laptop.png',true,'published'),
('30000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','airpods-pro-2','PREVIEW-APP2','AirPods Pro 2',699,799,'/__l5e/assets-v1/42de0e3e-0141-49e6-bec8-3e91c28ffab4/cet-earbuds.png',true,'published'),
('30000000-0000-0000-0000-000000000004','10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000007','ipad-air','PREVIEW-IPA','iPad Air',2199,2499,'/__l5e/assets-v1/d085ec11-7032-4afe-91e7-b5f4ad486589/cet-tablet.png',true,'published');
INSERT INTO public.product_translations(product_id,locale,title,description) SELECT id,'ka',model,'სადემონსტრაციო პროდუქტი. ზუსტი კონფიგურაცია, ფასი და ხელმისაწვდომობა გამოქვეყნებამდე დასადასტურებელია.' FROM public.store_products;
INSERT INTO public.product_translations(product_id,locale,title,description) SELECT id,'en',model,'Preview product. Exact configuration, price and availability require approval before sale.' FROM public.store_products;
INSERT INTO public.product_translations(product_id,locale,title,description) SELECT id,'ru',model,'Демонстрационный товар. Конфигурация, цена и наличие требуют подтверждения перед продажей.' FROM public.store_products;
INSERT INTO public.website_settings(key,value,public) VALUES('brand','"CET"',true),('hero','{"ka":{"eyebrow":"ტექნოლოგია თქვენი ყოველდღიურობისთვის","title":"ახალი თაობა.\nახალი შესაძლებლობები.","description":"აღმოაჩინეთ ტექნოლოგია, რომელიც თქვენს ცხოვრებას უკეთესობისკენ ცვლის."},"en":{"eyebrow":"TECHNOLOGY FOR YOUR EVERYDAY","title":"A new generation.\nNew possibilities.","description":"Discover thoughtfully selected technology for a better everyday."},"ru":{"eyebrow":"ТЕХНОЛОГИИ НА КАЖДЫЙ ДЕНЬ","title":"Новое поколение.\nНовые возможности.","description":"Откройте для себя технологии, которые делают жизнь лучше."}}',true);