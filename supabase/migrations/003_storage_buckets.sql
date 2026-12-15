-- TAWAF | طوف — Supabase Storage Bucket & Access Policies
-- Creates a public read bucket for verified destination & article photographs with admin-only uploads.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'destination-media',
  'destination-media',
  true,
  5242880, -- 5 MB max file size
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read destination media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'destination-media');

CREATE POLICY "Admin upload destination media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'destination-media'
    AND EXISTS (SELECT 1 FROM public.admin_profiles WHERE id = auth.uid())
  );

CREATE POLICY "Admin update destination media"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'destination-media'
    AND EXISTS (SELECT 1 FROM public.admin_profiles WHERE id = auth.uid())
  );

CREATE POLICY "Admin delete destination media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'destination-media'
    AND EXISTS (SELECT 1 FROM public.admin_profiles WHERE id = auth.uid())
  );
