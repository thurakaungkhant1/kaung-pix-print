-- The download link (file_url) must only be handed out by the verify-photo-pin
-- function after the PIN check. Signed-in users keep reading the gallery
-- details (name, preview, category, dates), but not the link itself.
REVOKE SELECT ON public.photos FROM anon, authenticated;
GRANT SELECT (id, client_name, file_size, preview_image, category, created_at, shooting_date, requires_pin)
  ON public.photos TO authenticated;

COMMENT ON COLUMN public.photos.file_url IS
  'Private download link. Not readable by app users; returned only by the verify-photo-pin function after the PIN check.';