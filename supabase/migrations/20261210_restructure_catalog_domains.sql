-- ==============================================================================
-- MIGRACIÓN 100% IDEMPOTENTE: REESTRUCTURACIÓN DE CATÁLOGO EN 3 DOMINIOS
-- 1. public.spirits       -> Espirituosos (Whiskys y Rones)
-- 2. public.merchandising -> Productos a vender (Merchandising / Accesorios)
-- 3. public.tastings      -> Catas y Experiencias (En la destilería / Fuera de la destilería)
--
-- Incluye migración automática desde public.products, políticas RLS, índices y
-- triggers de sincronización hacia public.products para mantener 100% de
-- compatibilidad con order_items, product_reviews y páginas públicas actuales.
-- ESTANCOS DISTILLING CO.
-- ==============================================================================

-- 0. ASEGURAR COLUMNAS BASE EN public.products PARA COMPATIBILIDAD DE TRIGGERS
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS discount_price NUMERIC(10, 2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS stock_quantity INTEGER DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description TEXT;

-- Añadir trazabilidad de dominio en order_items (sin romper FK existente)
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS item_type TEXT DEFAULT 'product';
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS item_name TEXT;

-- ==============================================================================
-- 1. TABLA: public.spirits (ESPIRITUOS: WHISKYS Y RONES)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.spirits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    spirit_type TEXT NOT NULL CHECK (spirit_type IN ('ron', 'whisky')),
    style TEXT DEFAULT '',
    abv TEXT DEFAULT '40% Vol.',
    age TEXT DEFAULT '',
    volume_ml INTEGER DEFAULT 750,
    case_bottles INTEGER DEFAULT 6,
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    case_price NUMERIC(10, 2),
    discount_price NUMERIC(10, 2),
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    short_description TEXT DEFAULT '',
    description TEXT DEFAULT '',
    long_description TEXT DEFAULT '',
    tasting_notes JSONB DEFAULT '{"nose":"","palate":"","finish":""}'::jsonb,
    image_url TEXT DEFAULT '',
    is_featured BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_spirits_type ON public.spirits (spirit_type);
CREATE INDEX IF NOT EXISTS idx_spirits_active ON public.spirits (is_active);
CREATE INDEX IF NOT EXISTS idx_spirits_featured ON public.spirits (is_featured);
CREATE INDEX IF NOT EXISTS idx_spirits_slug ON public.spirits (slug);

COMMENT ON TABLE public.spirits IS 'Catálogo dedicado exclusivamente a espirituosos (Rones y Whiskys) de Estancos Distilling Co.';

-- ==============================================================================
-- 2. TABLA: public.merchandising (PRODUCTOS A VENDER / MERCHANDISING)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.merchandising (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    subcategory TEXT NOT NULL DEFAULT 'accesorios',
    sku TEXT DEFAULT '',
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount_price NUMERIC(10, 2),
    stock_quantity INTEGER NOT NULL DEFAULT 0,
    short_description TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_merchandising_subcategory ON public.merchandising (subcategory);
CREATE INDEX IF NOT EXISTS idx_merchandising_active ON public.merchandising (is_active);
CREATE INDEX IF NOT EXISTS idx_merchandising_slug ON public.merchandising (slug);

COMMENT ON TABLE public.merchandising IS 'Catálogo dedicado exclusivamente a merchandising y accesorios de marca (cristalería, indumentaria, regalos).';

-- ==============================================================================
-- 3. TABLA: public.tastings (CATAS: EN LA DESTILERÍA Y FUERA DE LA DESTILERÍA)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.tastings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    location_type TEXT NOT NULL DEFAULT 'en_destileria'
        CHECK (location_type IN ('en_destileria', 'fuera_destileria')),
    price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    discount_price NUMERIC(10, 2),
    duration TEXT DEFAULT '2 horas',
    min_attendees INTEGER NOT NULL DEFAULT 1,
    max_attendees INTEGER NOT NULL DEFAULT 15,
    pairing_description TEXT DEFAULT '',
    includes JSONB DEFAULT '[]'::jsonb,
    short_description TEXT DEFAULT '',
    description TEXT DEFAULT '',
    image_url TEXT DEFAULT '',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tastings_location_type ON public.tastings (location_type);
CREATE INDEX IF NOT EXISTS idx_tastings_active ON public.tastings (is_active);
CREATE INDEX IF NOT EXISTS idx_tastings_slug ON public.tastings (slug);

COMMENT ON TABLE public.tastings IS 'Catálogo dedicado a experiencias de cata (en_destileria y fuera_destileria) con maridaje sensorial.';

-- ==============================================================================
-- 4. MIGRACIÓN DE DATOS EXISTENTES DESDE public.products (PRESERVANDO UUIDs)
-- ==============================================================================

-- 4.1 Migrar Espirituosos (ron y whisky) -> public.spirits
INSERT INTO public.spirits (
    id, slug, name, spirit_type, style, abv, age, price, case_price, discount_price,
    stock_quantity, short_description, description, long_description, tasting_notes,
    image_url, is_featured, is_active, created_at
)
SELECT
    p.id,
    COALESCE(NULLIF(p.slug, ''), lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || left(p.id::text, 6)),
    p.name,
    CASE WHEN lower(p.category::text) = 'whisky' THEN 'whisky' ELSE 'ron' END,
    COALESCE(to_jsonb(p)->>'type', CASE WHEN lower(p.category::text) = 'whisky' THEN 'Whisky de Altura' ELSE 'Ron Añejo de Altura' END),
    COALESCE(NULLIF(to_jsonb(p)->>'abv', ''), '40% Vol.'),
    COALESCE(to_jsonb(p)->>'age', ''),
    COALESCE(p.price, 0),
    ROUND(COALESCE(p.price, 0) * 6, 2),
    NULLIF(to_jsonb(p)->>'discount_price', '')::NUMERIC(10, 2),
    COALESCE(NULLIF(to_jsonb(p)->>'stock_quantity', '')::INTEGER, 0),
    COALESCE(to_jsonb(p)->>'short_description', ''),
    COALESCE(to_jsonb(p)->>'description', ''),
    COALESCE(to_jsonb(p)->>'long_description', ''),
    COALESCE(to_jsonb(p)->'tasting_notes', '{"nose":"","palate":"","finish":""}'::jsonb),
    COALESCE(to_jsonb(p)->>'image_url', ''),
    true,
    COALESCE(p.is_active, true),
    COALESCE(p.created_at, timezone('utc'::text, now()))
FROM public.products p
WHERE lower(p.category::text) IN ('ron', 'whisky')
  AND NOT EXISTS (SELECT 1 FROM public.spirits s WHERE s.id = p.id OR (p.slug IS NOT NULL AND s.slug = p.slug));

-- 4.2 Migrar Merchandising (accesorios y cualquier categoría no licor/experiencia) -> public.merchandising
INSERT INTO public.merchandising (
    id, slug, name, subcategory, sku, price, discount_price,
    stock_quantity, short_description, description, image_url, is_active, created_at
)
SELECT
    p.id,
    COALESCE(NULLIF(p.slug, ''), lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || left(p.id::text, 6)),
    p.name,
    COALESCE(NULLIF(lower(p.category::text), ''), 'accesorios'),
    upper(COALESCE(NULLIF(p.slug, ''), left(p.id::text, 8))),
    COALESCE(p.price, 0),
    NULLIF(to_jsonb(p)->>'discount_price', '')::NUMERIC(10, 2),
    COALESCE(NULLIF(to_jsonb(p)->>'stock_quantity', '')::INTEGER, 0),
    COALESCE(to_jsonb(p)->>'short_description', ''),
    COALESCE(to_jsonb(p)->>'description', ''),
    COALESCE(to_jsonb(p)->>'image_url', ''),
    COALESCE(p.is_active, true),
    COALESCE(p.created_at, timezone('utc'::text, now()))
FROM public.products p
WHERE lower(p.category::text) NOT IN ('ron', 'whisky', 'experiencia')
  AND NOT EXISTS (SELECT 1 FROM public.merchandising m WHERE m.id = p.id OR (p.slug IS NOT NULL AND m.slug = p.slug));

-- 4.3 Migrar Catas y Experiencias (experiencia) -> public.tastings
INSERT INTO public.tastings (
    id, slug, name, location_type, price, discount_price, duration,
    min_attendees, max_attendees, pairing_description, includes,
    short_description, description, image_url, is_active, created_at
)
SELECT
    p.id,
    COALESCE(NULLIF(p.slug, ''), lower(regexp_replace(p.name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || left(p.id::text, 6)),
    p.name,
    CASE
        WHEN lower(p.name) LIKE '%fuera%' OR lower(p.name) LIKE '%domicilio%' OR lower(p.name) LIKE '%evento%'
            THEN 'fuera_destileria'
        ELSE 'en_destileria'
    END,
    COALESCE(p.price, 0),
    NULLIF(to_jsonb(p)->>'discount_price', '')::NUMERIC(10, 2),
    COALESCE(to_jsonb(p)->'tour_details'->>'duration', '2 horas'),
    1,
    15,
    'Maridaje sensorial con chocolate fino de aroma, quesos maduros y gastronomía de autor.',
    COALESCE(to_jsonb(p)->'tour_details'->'includes', '[]'::jsonb),
    COALESCE(to_jsonb(p)->>'short_description', ''),
    COALESCE(to_jsonb(p)->>'description', ''),
    COALESCE(to_jsonb(p)->>'image_url', ''),
    COALESCE(p.is_active, true),
    COALESCE(p.created_at, timezone('utc'::text, now()))
FROM public.products p
WHERE lower(p.category::text) = 'experiencia'
  AND NOT EXISTS (SELECT 1 FROM public.tastings t WHERE t.id = p.id OR (p.slug IS NOT NULL AND t.slug = p.slug));

-- 4.4 Seed inicial de Cata Fuera de la Destilería (solo si aún no existe ninguna)
INSERT INTO public.tastings (
    slug, name, location_type, price, duration, min_attendees, max_attendees,
    pairing_description, includes, short_description, description, image_url, is_active
)
SELECT
    'cata-privada-fuera-destileria',
    'Cata Especializada Fuera de la Destilería',
    'fuera_destileria',
    45.00,
    '2 horas',
    6,
    40,
    'Maridaje de autor con chocolate fino de aroma ecuatoriano, frutos secos y quesos maduros.',
    '["Dirección por Maestros Destiladores y Whisky Ambassadors", "Degustación de Rones y Whiskys Estancos", "Cristalería especializada y material de cata", "Maridaje sensorial dedicado"]'::jsonb,
    'Trasladamos nuestra cata sensorial y maridaje de autor a tu evento privado, hotel o empresa.',
    'Experiencia de cata especializada fuera de la destilería dirigida por Maestros Destiladores y Whisky Ambassadors certificados, con degustación guiada de nuestros Rones y Whiskys de altura acompañados de maridaje gastronómico dedicado.',
    'https://qgbwjkjgnyaynctlqxvq.supabase.co/storage/v1/object/public/views/CataFueraDestilria.jpg',
    true
WHERE NOT EXISTS (
    SELECT 1 FROM public.tastings WHERE location_type = 'fuera_destileria'
);

-- ==============================================================================
-- 5. FUNCIÓN Y TRIGGERS DE SINCRONIZACIÓN HACIA public.products (COMPATIBILIDAD)
-- Garantiza que order_items.product_id -> products(id) y vistas existentes
-- permanezcan 100% íntegras al crear/editar desde las 3 nuevas tablas.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.sync_spirit_to_products()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE public.products SET is_active = false WHERE id = OLD.id;
        RETURN OLD;
    END IF;

    INSERT INTO public.products (id, slug, name, category, price, discount_price, stock_quantity, is_active, image_url, description)
    VALUES (NEW.id, NEW.slug, NEW.name, NEW.spirit_type::public.product_category, NEW.price, NEW.discount_price, NEW.stock_quantity, NEW.is_active, NEW.image_url, NEW.description)
    ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug,
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        discount_price = EXCLUDED.discount_price,
        stock_quantity = EXCLUDED.stock_quantity,
        is_active = EXCLUDED.is_active,
        image_url = EXCLUDED.image_url,
        description = EXCLUDED.description;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.sync_merchandising_to_products()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE public.products SET is_active = false WHERE id = OLD.id;
        RETURN OLD;
    END IF;

    INSERT INTO public.products (id, slug, name, category, price, discount_price, stock_quantity, is_active, image_url, description)
    VALUES (NEW.id, NEW.slug, NEW.name, 'accesorios'::public.product_category, NEW.price, NEW.discount_price, NEW.stock_quantity, NEW.is_active, NEW.image_url, NEW.description)
    ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug,
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        discount_price = EXCLUDED.discount_price,
        stock_quantity = EXCLUDED.stock_quantity,
        is_active = EXCLUDED.is_active,
        image_url = EXCLUDED.image_url,
        description = EXCLUDED.description;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.sync_tasting_to_products()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        UPDATE public.products SET is_active = false WHERE id = OLD.id;
        RETURN OLD;
    END IF;

    INSERT INTO public.products (id, slug, name, category, price, discount_price, stock_quantity, is_active, image_url, description)
    VALUES (NEW.id, NEW.slug, NEW.name, 'experiencia'::public.product_category, NEW.price, NEW.discount_price, NEW.max_attendees, NEW.is_active, NEW.image_url, NEW.description)
    ON CONFLICT (id) DO UPDATE SET
        slug = EXCLUDED.slug,
        name = EXCLUDED.name,
        category = EXCLUDED.category,
        price = EXCLUDED.price,
        discount_price = EXCLUDED.discount_price,
        stock_quantity = EXCLUDED.stock_quantity,
        is_active = EXCLUDED.is_active,
        image_url = EXCLUDED.image_url,
        description = EXCLUDED.description;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Triggers updated_at
DROP TRIGGER IF EXISTS trg_spirits_updated_at ON public.spirits;
CREATE TRIGGER trg_spirits_updated_at
    BEFORE UPDATE ON public.spirits
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_merchandising_updated_at ON public.merchandising;
CREATE TRIGGER trg_merchandising_updated_at
    BEFORE UPDATE ON public.merchandising
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_tastings_updated_at ON public.tastings;
CREATE TRIGGER trg_tastings_updated_at
    BEFORE UPDATE ON public.tastings
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Triggers de espejo hacia public.products
DROP TRIGGER IF EXISTS trg_sync_spirit_to_products ON public.spirits;
CREATE TRIGGER trg_sync_spirit_to_products
    AFTER INSERT OR UPDATE OR DELETE ON public.spirits
    FOR EACH ROW EXECUTE FUNCTION public.sync_spirit_to_products();

DROP TRIGGER IF EXISTS trg_sync_merchandising_to_products ON public.merchandising;
CREATE TRIGGER trg_sync_merchandising_to_products
    AFTER INSERT OR UPDATE OR DELETE ON public.merchandising
    FOR EACH ROW EXECUTE FUNCTION public.sync_merchandising_to_products();

DROP TRIGGER IF EXISTS trg_sync_tasting_to_products ON public.tastings;
CREATE TRIGGER trg_sync_tasting_to_products
    AFTER INSERT OR UPDATE OR DELETE ON public.tastings
    FOR EACH ROW EXECUTE FUNCTION public.sync_tasting_to_products();

-- ==============================================================================
-- 6. ROW LEVEL SECURITY (RLS) Y POLÍTICAS DE ACCESO
-- ==============================================================================
ALTER TABLE public.spirits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchandising ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tastings ENABLE ROW LEVEL SECURITY;

-- Políticas para public.spirits
DROP POLICY IF EXISTS "Lectura pública de espirituosos activos" ON public.spirits;
CREATE POLICY "Lectura pública de espirituosos activos"
ON public.spirits FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS "Admin gestión total de espirituosos" ON public.spirits;
CREATE POLICY "Admin gestión total de espirituosos"
ON public.spirits FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Políticas para public.merchandising
DROP POLICY IF EXISTS "Lectura pública de merchandising activo" ON public.merchandising;
CREATE POLICY "Lectura pública de merchandising activo"
ON public.merchandising FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS "Admin gestión total de merchandising" ON public.merchandising;
CREATE POLICY "Admin gestión total de merchandising"
ON public.merchandising FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Políticas para public.tastings
DROP POLICY IF EXISTS "Lectura pública de catas activas" ON public.tastings;
CREATE POLICY "Lectura pública de catas activas"
ON public.tastings FOR SELECT TO anon USING (is_active = true);

DROP POLICY IF EXISTS "Admin gestión total de catas" ON public.tastings;
CREATE POLICY "Admin gestión total de catas"
ON public.tastings FOR ALL TO authenticated USING (true) WITH CHECK (true);
