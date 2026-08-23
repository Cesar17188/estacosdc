-- ==============================================================================
-- MIGRACIÓN 100% IDEMPOTENTE: SISTEMA DE CALIFICACIONES Y RESEÑAS
-- RELACIÓN: product_reviews -> products (FOREIGN KEY)
-- ESTANCOS DISTILLING CO.
-- ==============================================================================

-- 1. CREACIÓN DE LA TABLA (SI NO EXISTE)
CREATE TABLE IF NOT EXISTS public.product_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
    product_slug TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_city TEXT DEFAULT 'Ecuador',
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    title TEXT,
    comment TEXT NOT NULL,
    is_verified BOOLEAN DEFAULT true,
    is_approved BOOLEAN DEFAULT true,
    helpful_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. ASEGURAR COLUMNA 'product_id' Y FOREIGN KEY (SI LA TABLA YA FUE CREADA PREVIAMENTE)
DO $$ 
BEGIN
    -- Añadir columna product_id si no existe
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
          AND table_name = 'product_reviews' 
          AND column_name = 'product_id'
    ) THEN
        ALTER TABLE public.product_reviews 
        ADD COLUMN product_id UUID REFERENCES public.products(id) ON DELETE CASCADE;
    END IF;
END $$;

-- 3. VINCULAR OPINIONES EXISTENTES AL ID REAL DE SU PRODUCTO
UPDATE public.product_reviews pr
SET product_id = p.id
FROM public.products p
WHERE pr.product_id IS NULL
  AND (
      p.slug = pr.product_slug 
      OR (pr.product_slug = 'ron-legarda' AND (p.name ILIKE '%legarda%' OR p.slug ILIKE '%legarda%'))
      OR (pr.product_slug = 'whisky-real-audiencia' AND (p.name ILIKE '%audiencia%' OR p.slug ILIKE '%audiencia%'))
      OR (pr.product_slug = 'whiskey-chillos-valley' AND (p.name ILIKE '%chillos%' OR p.name ILIKE '%valley%' OR p.slug ILIKE '%chillos%'))
  );

-- 4. ÍNDICES DE BÚSQUEDA Y RENDIMIENTO
CREATE INDEX IF NOT EXISTS idx_product_reviews_product_id ON public.product_reviews (product_id);
CREATE INDEX IF NOT EXISTS idx_product_reviews_slug ON public.product_reviews (product_slug);
CREATE INDEX IF NOT EXISTS idx_product_reviews_created ON public.product_reviews (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_product_reviews_approved ON public.product_reviews (is_approved);

-- 5. HABILITAR ROW LEVEL SECURITY (RLS)
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- 6. POLÍTICAS DE SEGURIDAD (ELIMINAR SI EXISTEN Y RECREAR LIMPIAMENTE)
DROP POLICY IF EXISTS "Lectura pública de opiniones aprobadas" ON public.product_reviews;
CREATE POLICY "Lectura pública de opiniones aprobadas"
ON public.product_reviews
FOR SELECT
TO anon, authenticated
USING (is_approved = true);

DROP POLICY IF EXISTS "Inserción pública de opiniones" ON public.product_reviews;
CREATE POLICY "Inserción pública de opiniones"
ON public.product_reviews
FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Actualizar votos útiles de opiniones" ON public.product_reviews;
CREATE POLICY "Actualizar votos útiles de opiniones"
ON public.product_reviews
FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- ==============================================================================
-- 7. RESEÑAS INICIALES DE CATA (SE INSERTAN SOLO SI NO EXISTEN)
-- ==============================================================================

-- Ron Estancos Legarda
INSERT INTO public.product_reviews (product_id, product_slug, customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
SELECT 
    p.id,
    'ron-legarda',
    r.customer_name,
    r.customer_city,
    r.rating,
    r.title,
    r.comment,
    r.is_verified,
    r.is_approved,
    r.helpful_count,
    r.created_at
FROM (
    VALUES
    ('Esteban Vintimilla', 'Quito, Ecuador', 5, 'Una joya de la destilación andina', 'El balance entre el roble tostado y la melaza es extraordinario. Se nota de inmediato la suavidad que le otorga el añejamiento en altura. Uno de los mejores rones que he probado.', true, true, 14, now() - INTERVAL '5 days'),
    ('Camila Benalcázar', 'Cumbayá, Ecuador', 5, 'Sedoso e inconfundible', 'Lo maridé con chocolate fino de aroma al 70% como recomiendan y la experiencia fue de otro nivel. Las notas a toffee y vainilla persisten deliciosamente.', true, true, 9, now() - INTERVAL '12 days'),
    ('Dr. Mateo Salgado', 'Cuenca, Ecuador', 5, 'Elegancia pura en copa', 'Presentación impecable y sabor profundo sin el ardor alcohólico común en rones comerciales. Un orgullo ecuatoriano.', true, true, 6, now() - INTERVAL '20 days'),
    ('Alejandro Morales', 'Guayaquil, Ecuador', 4, 'Gran cuerpo y complejidad', 'Excelente ron para tomar solo en copa tulipán. Muy aromático y con un toque amaderado agradable.', true, true, 3, now() - INTERVAL '28 days')
) AS r(customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
LEFT JOIN public.products p ON (p.slug = 'ron-legarda' OR p.slug = 'ron-estancos-legarda' OR p.name ILIKE '%legarda%')
WHERE NOT EXISTS (
    SELECT 1 FROM public.product_reviews pr 
    WHERE pr.product_slug = 'ron-legarda' AND pr.customer_name = r.customer_name
);

-- Whisky Real Audiencia Single Malt
INSERT INTO public.product_reviews (product_id, product_slug, customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
SELECT 
    p.id,
    'whisky-real-audiencia',
    r.customer_name,
    r.customer_city,
    r.rating,
    r.title,
    r.comment,
    r.is_verified,
    r.is_approved,
    r.helpful_count,
    r.created_at
FROM (
    VALUES
    ('Santiago Moncayo', 'Quito, Ecuador', 5, 'El Single Malt que le hacía falta al país', 'Increíble perfil sensorial. La combinación de cebada malteada y agua de glaciar crea una textura aterciopelada con toques de miel de páramo y turba sutil.', true, true, 18, now() - INTERVAL '3 days'),
    ('Rodrigo Alarcón', 'Ambato, Ecuador', 5, 'A la altura de los mejores whiskies del mundo', 'Destilado con maestría. Notas a manzana asada y roble perfectamente integradas. Se ha convertido en mi favorito para ocasiones especiales.', true, true, 11, now() - INTERVAL '9 days'),
    ('Valeria Cárdenas', 'Quito, Ecuador', 5, 'Aroma cautivador y final prolongado', 'El ahumado tenue de turba con el fondo de vainilla es sublime. Una obra maestra andina.', true, true, 7, now() - INTERVAL '16 days'),
    ('Fernando Dávila', 'Loja, Ecuador', 4, 'Gran maduración en altura', 'Muy buen whisky, suave al paladar con notas dulces y especiadas bien marcadas.', true, true, 4, now() - INTERVAL '25 days')
) AS r(customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
LEFT JOIN public.products p ON (p.slug = 'whisky-real-audiencia' OR p.name ILIKE '%audiencia%')
WHERE NOT EXISTS (
    SELECT 1 FROM public.product_reviews pr 
    WHERE pr.product_slug = 'whisky-real-audiencia' AND pr.customer_name = r.customer_name
);

-- Whiskey Chillos Valley Grain
INSERT INTO public.product_reviews (product_id, product_slug, customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
SELECT 
    p.id,
    'whiskey-chillos-valley',
    r.customer_name,
    r.customer_city,
    r.rating,
    r.title,
    r.comment,
    r.is_verified,
    r.is_approved,
    r.helpful_count,
    r.created_at
FROM (
    VALUES
    ('Gabriel Ponce', 'Valle de Los Chillos, Ecuador', 5, 'Increíblemente suave y versátil', 'El sabor a maíz tostado y mantequilla de almendras es fascinante. Perfecto para cócteles de autor o con una sola roca de hielo.', true, true, 12, now() - INTERVAL '4 days'),
    ('Andrea Jaramillo', 'Quito, Ecuador', 5, 'Sorprendente frescura y dulzura natural', 'Un whiskey muy fácil de beber y lleno de matices a miel y flores. Muy recomendado para quienes aprecian destilados de grano fino.', true, true, 8, now() - INTERVAL '11 days'),
    ('Nicolás Carrera', 'Manta, Ecuador', 4, 'Excelente relación calidad y sabor', 'Un destilado muy limpio y agradable. El final es suave con toques especiados ligeros.', true, true, 5, now() - INTERVAL '19 days')
) AS r(customer_name, customer_city, rating, title, comment, is_verified, is_approved, helpful_count, created_at)
LEFT JOIN public.products p ON (p.slug = 'whiskey-chillos-valley' OR p.name ILIKE '%chillos%' OR p.name ILIKE '%valley%')
WHERE NOT EXISTS (
    SELECT 1 FROM public.product_reviews pr 
    WHERE pr.product_slug = 'whiskey-chillos-valley' AND pr.customer_name = r.customer_name
);
