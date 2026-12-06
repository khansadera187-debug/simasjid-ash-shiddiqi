-- =====================================================================
-- SiMasjid · WhatsApp otomatis (Fonnte)
-- Menandai sumbangan yang sudah diingatkan / dikonfirmasi lewat WhatsApp
-- =====================================================================
alter table public.sumbangan add column if not exists diingatkan_at timestamptz;
alter table public.sumbangan add column if not exists dikonfirmasi_wa_at timestamptz;
