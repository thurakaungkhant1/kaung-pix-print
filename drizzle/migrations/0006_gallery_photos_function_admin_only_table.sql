-- Signed-in users read the gallery through a function that returns only the
-- safe album details; the photos table itself is readable by admins only.
CREATE OR REPLACE FUNCTION public.gallery_photos()
RETURNS TABLE (
  id integer,
  client_name text,
  file_size bigint,
  preview_image text,
  category text,
  created_at timestamptz,
  shooting_date date,
  requires_pin boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.client_name, p.file_size, p.preview_image, p.category,
         p.created_at, p.shooting_date, p.requires_pin
  FROM public.photos p
  WHERE auth.uid() IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.gallery_photos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gallery_photos() TO authenticated, service_role;

DROP POLICY IF EXISTS "Authenticated users can view photos" ON public.photos;
CREATE POLICY "Admins can view photos" ON public.photos
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role));