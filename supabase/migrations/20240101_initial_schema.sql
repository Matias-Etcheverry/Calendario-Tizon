-- Migración Inicial: Esquema del Calendario

-- 1. Crear la tabla de eventos
CREATE TABLE IF NOT EXISTS public.eventos (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    title text NOT NULL,
    date date NOT NULL,
    start_time time NOT NULL,
    end_time time NOT NULL,
    user_id uuid REFERENCES auth.users(id) NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Habilitar RLS (Row Level Security)
ALTER TABLE public.eventos ENABLE ROW LEVEL SECURITY;

-- 3. Políticas de RLS
-- Permitir SELECT solo a usuarios autenticados
CREATE POLICY "Permitir select a usuarios autenticados" 
ON public.eventos FOR SELECT 
TO authenticated 
USING (true);

-- Permitir INSERT solo a usuarios autenticados (y automáticamente asignar su user_id)
CREATE POLICY "Permitir insert a usuarios autenticados" 
ON public.eventos FOR INSERT 
TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- Permitir UPDATE solo al creador del evento
CREATE POLICY "Permitir update al creador" 
ON public.eventos FOR UPDATE 
TO authenticated 
USING (auth.uid() = user_id);

-- Permitir DELETE solo al creador del evento
CREATE POLICY "Permitir delete al creador" 
ON public.eventos FOR DELETE 
TO authenticated 
USING (auth.uid() = user_id);

-- 4. Función y Trigger para Validar Solapamiento de Horarios
CREATE OR REPLACE FUNCTION check_event_overlap()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM public.eventos
        WHERE date = NEW.date
        AND id != NEW.id -- Ignorar el mismo evento si es un UPDATE
        AND (
            (NEW.start_time < end_time AND NEW.end_time > start_time)
        )
    ) THEN
        RAISE EXCEPTION 'No disponible: Existe un solapamiento de horarios en esta fecha.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_event_overlap
BEFORE INSERT OR UPDATE ON public.eventos
FOR EACH ROW EXECUTE FUNCTION check_event_overlap();
