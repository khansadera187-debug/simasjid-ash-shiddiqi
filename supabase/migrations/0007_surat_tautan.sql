-- Link scan PDF surat (disimpan di Google Drive panitia)
alter table public.surat add column if not exists tautan text check (tautan is null or (tautan ~ '^https://[^\s]+$' and length(tautan) <= 500));
